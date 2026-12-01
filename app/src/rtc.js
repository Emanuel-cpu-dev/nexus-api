export class RtcManager {
  constructor({ socket, callId, myId, localStream, onTrack, onError } = {}) {
    this.socket = socket;
    this.callId = callId;
    this.myId = myId;
    this.localStream = localStream || null;
    this.onTrack = onTrack || (() => {});
    this.onError = onError || (() => {});
    this.peers = new Map();
    this.pending = new Map();
    this.videoSenders = new Map();
    this.audioSenders = new Map();
    // Un stream fusionado por participante: el audio nunca debe depender del
    // último evento de video (si se pierde, se ve al otro pero no se escucha).
    this.remoteStreams = new Map();
    this.offering = new Set();
    this.reoffer = new Set();
    this.offerTimers = new Map();
    this.offerRetries = new Map();
    this.negotiationTimers = new Map();
    this.remoteDescriptions = new Map();
    this.remoteOfferSeqs = new Map();
    // Cola por par: offer/answer/rollback nunca se pisan entre sí (el error de
    // "SSL role" aparece cuando dos señales se aplican al mismo tiempo).
    this.queues = new Map();
    this.signalSeq = 0;
    this.connectionRetries = new Map();
    this.recoverTimers = new Map();
    this.destroyed = false;

    const iceServers = [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' }
    ];
    try {
      const turn = JSON.parse(localStorage.getItem('nexus_turn') || 'null');
      if (turn && turn.urls) iceServers.push(turn);
    } catch {
      /* TURN inválido: se ignoran los STUN de Google */
    }
    this.iceServers = iceServers;

    this._onSignal = this._onSignal.bind(this);
    this.socket?.on('call:signal', this._onSignal);
  }

  syncPeers(ids = []) {
    if (this.destroyed) return;
    const unique = [...new Set(ids)].filter((id) => id && id !== this.myId);

    for (const [id, pc] of this.peers) {
      if (!unique.includes(id)) {
        pc.close();
        this.peers.delete(id);
        this.pending.delete(id);
        this.videoSenders.delete(id);
        this.audioSenders.delete(id);
        this.remoteStreams.delete(id);
        this.remoteDescriptions.delete(id);
        this.remoteOfferSeqs.delete(id);
        this.offering.delete(id);
        this.reoffer.delete(id);
        clearTimeout(this.negotiationTimers.get(id));
        this.negotiationTimers.delete(id);
        clearTimeout(this.offerTimers.get(id));
        this.offerTimers.delete(id);
        this.offerRetries.delete(id);
        clearTimeout(this.recoverTimers.get(id));
        this.recoverTimers.delete(id);
        this.connectionRetries.delete(id);
        this.queues.delete(id);
      }
    }

    for (const id of unique) {
      if (this.peers.has(id)) continue;
      this._createPeer(id);
      // El participante con el userId más pequeño crea la oferta. El otro solo
      // responde, para que no choquen dos offers (glare).
      if (String(this.myId) < String(id)) this._requestOffer(id);
    }
  }

  // El micrófono/cámara pueden abrirse después de que llegó la oferta.
  // Al llegar el stream se agregan las pistas y se renegocia para que el audio
  // y el video lleguen también al otro participante.
  setLocalStream(stream) {
    if (this.destroyed) return;
    this.localStream = stream || null;
    for (const [id, pc] of this.peers) {
      const sending = new Set(pc.getSenders().map((sender) => sender.track));
      for (const track of this.localStream?.getTracks() || []) {
        if (sending.has(track)) continue;
        const sender = pc.addTrack(track, this.localStream);
        if (track.kind === 'video') this.videoSenders.set(id, sender);
        if (track.kind === 'audio') {
          this.audioSenders.set(id, sender);
          try {
            const params = sender.getParameters();
            params.encodings = [{ maxBitrate: 48000, priority: 'high', networkPriority: 'high' }];
            sender.setParameters(params).catch(() => {});
          } catch {
            /* Parámetros no soportados. */
          }
        }
      }
    }
    // El navegador dispara `onnegotiationneeded` cuando se agregan pistas.
    // No llamamos a _offer acá también: dos offers simultáneos causaban
    // "wrong state" y conflictos de rol SSL (se veía, pero no se escuchaba).
  }

  renegotiate() {
    if (this.destroyed) return;
    for (const id of this.peers.keys()) this._scheduleOffer(id);
  }

  _scheduleOffer(id, delay = 120) {
    if (this.destroyed || !this.peers.has(id)) return;
    clearTimeout(this.negotiationTimers.get(id));
    this.negotiationTimers.set(id, setTimeout(() => {
      this.negotiationTimers.delete(id);
      this._requestOffer(id);
    }, delay));
  }

  // Serializa la señalización de cada par. Sin esto, un answer y un offer
  // entrantes pueden aplicarse a medias y romper la negociación DTLS.
  _enqueue(id, task) {
    const previous = this.queues.get(id) || Promise.resolve();
    const run = previous.catch(() => {}).then(task);
    this.queues.set(id, run);
    const clear = () => { if (this.queues.get(id) === run) this.queues.delete(id); };
    run.then(clear, clear);
    return run;
  }

  _requestOffer(id, iceRestart = false) {
    return this._enqueue(id, () => this._offer(id, iceRestart));
  }

  // El participante mayor nunca ofrece: le pide al menor que renegocie. Así
  // cada par tiene un único oferente y no pueden chocar dos offers.
  _requestRenegotiation(id) {
    if (this.destroyed || !this.peers.has(id)) return;
    clearTimeout(this.negotiationTimers.get(id));
    this.negotiationTimers.set(id, setTimeout(() => {
      this.negotiationTimers.delete(id);
      if (this.destroyed || !this.peers.has(id)) return;
      this.socket?.emit('call:signal', {
        to: id,
        callId: this.callId,
        data: { type: 'need-offer' }
      });
    }, 120));
  }

  _createPeer(id) {
    if (this.peers.has(id)) return this.peers.get(id);
    const pc = new RTCPeerConnection({
      iceServers: this.iceServers,
      iceCandidatePoolSize: 2,
      bundlePolicy: 'max-bundle',
      rtcpMuxPolicy: 'require',
      iceTransportPolicy: 'all'
    });
    this.peers.set(id, pc);

    for (const track of this.localStream?.getTracks() || []) {
      const sender = pc.addTrack(track, this.localStream);
      if (track.kind === 'video') this.videoSenders.set(id, sender);
      if (track.kind === 'audio') {
        this.audioSenders.set(id, sender);
        // Voz en tiempo real: menos buffer implica menos retardo de ida y vuelta.
        try {
          const params = sender.getParameters();
          params.encodings = [{ maxBitrate: 48000, priority: 'high', networkPriority: 'high' }];
          sender.setParameters(params).catch(() => {});
        } catch {
          /* Parámetros no soportados: el navegador usa sus valores por defecto. */
        }
      }
    }

    pc.onicecandidate = (event) => {
      if (!event.candidate || !this.socket || this.destroyed) return;
      const candidate = event.candidate.toJSON ? event.candidate.toJSON() : event.candidate;
      this.socket.emit('call:signal', {
        to: id,
        callId: this.callId,
        data: { type: 'ice', candidate }
      });
    };

    pc.ontrack = (event) => {
      // Audio y video pueden llegar en eventos distintos (o con streams
      // distintos al compartir pantalla). Mergeamos todo en UN stream estable.
      let merged = this.remoteStreams.get(id);
      if (!merged) {
        merged = new MediaStream();
        this.remoteStreams.set(id, merged);
      }
      const incoming = event.streams?.[0] || new MediaStream([event.track]);
      for (const track of incoming.getTracks()) {
        if (!merged.getTracks().some((existing) => existing.id === track.id)) merged.addTrack(track);
      }
      const publish = () => {
        // Copia nueva: si llega una pista después (audio/video en eventos
        // distintos), React/memo debe volver a renderizar el tile y el <audio>.
        this.onTrack(id, new MediaStream(merged.getTracks()));
      };
      publish();
      // Si la cámara se apagó y volvió, el navegador puede dejar el último frame
      // congelado hasta que la pista vuelve a emitir.
      event.track.onunmute = publish;
    };

    // Un solo oferente por par: el menor offers, el mayor pide renegociación.
    pc.onnegotiationneeded = () => {
      if (String(this.myId) < String(id)) this._scheduleOffer(id);
      else this._requestRenegotiation(id);
    };

    // NAT/4G: la señalización puede seguir viva aunque el media muera. Reactivamos
    // ICE en vez de dejar la cámara del otro congelada para siempre.
    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      if (state === 'connected') {
        this.connectionRetries.set(id, 0);
        return;
      }
      if (state === 'failed' || state === 'disconnected') this._recoverPeer(id, pc);
    };
    pc.oniceconnectionstatechange = () => {
      const state = pc.iceConnectionState;
      if (state === 'failed' || state === 'disconnected') this._recoverPeer(id, pc);
    };

    return pc;
  }

  _recoverPeer(id, pc) {
    if (this.destroyed || this.peers.get(id) !== pc) return;
    // Un solo lado renegocia: si los dos lanzan ofertas al mismo tiempo se
    // produce glare y la cámara puede quedar detenida igual que antes.
    if (String(this.myId) >= String(id)) return;
    clearTimeout(this.recoverTimers.get(id));
    this.recoverTimers.set(id, setTimeout(async () => {
      if (this.destroyed || this.peers.get(id) !== pc) return;
      const state = pc.connectionState || pc.iceConnectionState;
      if (state === 'connected' || state === 'completed' || state === 'stable') return;
      const attempt = (this.connectionRetries.get(id) || 0) + 1;
      if (attempt > 4) return;
      this.connectionRetries.set(id, attempt);
      try {
        if (pc.signalingState === 'have-local-offer') {
          await pc.setRemoteDescription({ type: 'rollback' });
        }
        if (typeof pc.restartIce === 'function') pc.restartIce();
        await this._requestOffer(id, true);
      } catch (error) {
        if (!this._isBenignSignalError(error)) this.onError(error);
      }
    }, 1500));
  }

  async _offer(id, iceRestart = false) {
    if (this.destroyed || !this.peers.has(id)) return;
    const pc = this.peers.get(id);
    // Si ya hay una oferta en curso, se marca para enviar otra cuando llegue la respuesta.
    if (this.offering.has(id) || pc.signalingState !== 'stable') {
      this.reoffer.add(id);
      return;
    }
    this.offering.add(id);
    clearTimeout(this.offerTimers.get(id));
    this.offerTimers.delete(id);
    try {
      const offer = await pc.createOffer({ iceRestart });
      await pc.setLocalDescription(offer);
      const seq = ++this.signalSeq;
      this.socket?.emit('call:signal', {
        to: id,
        callId: this.callId,
        data: { type: 'offer', description: pc.localDescription, seq }
      });
      // Si el otro participante todavía no abrió su conexión, la oferta se pierde.
      // Reintentamos con ICE restart para que el tercero y los siguientes sí se escuchen.
      const attempt = this.offerRetries.get(id) || 0;
      if (!pc.remoteDescription && attempt < 3) {
        this.offerTimers.set(id, setTimeout(async () => {
          if (this.destroyed || this.peers.get(id) !== pc || pc.remoteDescription) return;
          try {
            if (pc.signalingState === 'have-local-offer') {
              await pc.setRemoteDescription({ type: 'rollback' });
            }
          } catch {
            /* El navegador no soporta rollback: se conserva la oferta anterior. */
          }
          this.offerRetries.set(id, attempt + 1);
          this.offerTimers.delete(id);
          this._requestOffer(id, true);
        }, 6000));
      }
    } catch (error) {
      if (!this._isBenignSignalError(error)) this.onError(error);
    } finally {
      this.offering.delete(id);
      if (this.reoffer.has(id)) {
        this.reoffer.delete(id);
        this._requestOffer(id);
      }
    }
  }

  async _flush(id, pc) {
    const candidates = this.pending.get(id) || [];
    this.pending.delete(id);
    for (const candidate of candidates) {
      try {
        await pc.addIceCandidate(candidate);
      } catch {
        /* candidate obsoleto */
      }
    }
  }

  _isBenignSignalError(error) {
    const message = String(error?.message || error || '');
    // Carreras normales de señalización: ya no molestamos al usuario con texto
    // técnico en inglés por una respuesta o una offer que llegó tarde.
    return /wrong state|stable|not allowed|SSL role|ERROR_CONTENT|rolled back|ignored/i.test(message);
  }

  async _onSignal(payload) {
    if (this.destroyed || !payload || payload.callId !== this.callId || payload.from === this.myId) return;
    const { from, data } = payload;
    if (!data) return;

    if (data.type === 'ice') {
      const pc = this.peers.get(from);
      try {
        if (pc?.remoteDescription) await pc.addIceCandidate(data.candidate);
        else this.pending.set(from, [...(this.pending.get(from) || []), data.candidate]);
      } catch {
        /* candidato obsoleto */
      }
      return;
    }

    if (data.type === 'need-offer') {
      if (String(this.myId) < String(from)) this._requestOffer(from);
      return;
    }

    // Offer y answer se aplican en cola: nunca dos señales a la vez para el
    // mismo par. Eso era lo que dejaba el audio cortado y saltaba el SSL role.
    return this._enqueue(from, () => this._handleSignal(from, data));
  }

  async _handleSignal(from, data) {
    try {
      if (data.type === 'offer') {
        const description = data.description;
        if (!description?.sdp) return;
        const pc = this._createPeer(from);
        const seq = Number(data.seq) || 0;
        if (seq && seq < (this.remoteOfferSeqs.get(from) || 0)) return;
        if (pc.signalingState === 'stable' && this.remoteDescriptions.get(from) === description.sdp) return;

        clearTimeout(this.offerTimers.get(from));
        this.offerTimers.delete(from);
        this.offerRetries.delete(from);

        // Glare: el ID mayor cede (perfect negotiation). El menor mantiene su
        // oferta y nunca hace rollback: así no se cruzan dos roles DTLS.
        const polite = String(this.myId) > String(from);
        const collision = pc.signalingState !== 'stable' || this.offering.has(from);
        if (collision) {
          if (!polite) return;
          try {
            await pc.setRemoteDescription({ type: 'rollback' });
          } catch (error) {
            if (!this._isBenignSignalError(error)) this.onError(error);
            return;
          }
        }
        if (pc.signalingState === 'have-remote-offer' || pc.signalingState === 'closed') return;

        await pc.setRemoteDescription(description);
        if (seq) this.remoteOfferSeqs.set(from, seq);
        this.remoteDescriptions.set(from, description.sdp);
        await this._flush(from, pc);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        this.socket?.emit('call:signal', {
          to: from,
          callId: this.callId,
          data: { type: 'answer', description: pc.localDescription }
        });
        if (this.reoffer.has(from)) {
          this.reoffer.delete(from);
          this._requestOffer(from);
        }
        return;
      }

      if (data.type === 'answer') {
        const pc = this.peers.get(from);
        if (!pc) return;
        clearTimeout(this.offerTimers.get(from));
        this.offerTimers.delete(from);
        this.offerRetries.delete(from);
        // Si ya estamos en stable, era una answer duplicada o tardía.
        if (pc.signalingState !== 'have-local-offer') {
          this.reoffer.delete(from);
          return;
        }
        await pc.setRemoteDescription(data.description);
        this.remoteDescriptions.set(from, String(data.description?.sdp || ''));
        await this._flush(from, pc);
        if (this.reoffer.has(from)) {
          this.reoffer.delete(from);
          this._requestOffer(from);
        }
      }
    } catch (error) {
      if (!this._isBenignSignalError(error)) this.onError(error);
    }
  }

  async replaceVideoTrack(track, stream) {
    if (stream) this.localStream = stream;
    const operations = [];
    for (const [id, pc] of this.peers) {
      const senders = pc.getSenders();
      const sender = this.videoSenders.get(id);
      if (sender && senders.includes(sender)) {
        operations.push(sender.replaceTrack(track || null));
      } else if (track) {
        // No había cámara: compartir pantalla debe crear el sender y negociarlo.
        const added = pc.addTrack(track, this.localStream || new MediaStream([track]));
        this.videoSenders.set(id, added);
        if (String(this.myId) < String(id)) operations.push(this._requestOffer(id));
        else this._requestRenegotiation(id);
      }
    }
    await Promise.allSettled(operations);
  }

  // El audio se reemplaza aparte del video: así compartir una pestaña con
  // sonido no borra el micrófono, y al detener la presentación se puede volver
  // a la voz original sin renegociar toda la conexión.
  async replaceAudioTrack(track) {
    // Mantenemos el stream local al día: un participante que entre durante la
    // presentación debe recibir la mezcla actual, no el audio anterior.
    const video = this.localStream?.getVideoTracks?.() || [];
    if (track) this.localStream = new MediaStream([track, ...video]);
    else this.localStream = video.length ? new MediaStream(video) : null;
    const operations = [];
    for (const [id, pc] of this.peers) {
      const senders = pc.getSenders();
      let sender = this.audioSenders.get(id);
      if (!sender || !senders.includes(sender)) {
        sender = senders.find((item) => item.track?.kind === 'audio') || null;
      }
      if (sender) {
        this.audioSenders.set(id, sender);
        operations.push(sender.replaceTrack(track || null));
      } else if (track) {
        const added = pc.addTrack(track, new MediaStream([track]));
        this.audioSenders.set(id, added);
        if (String(this.myId) < String(id)) operations.push(this._requestOffer(id));
        else operations.push(this._requestRenegotiation(id));
      }
    }
    await Promise.allSettled(operations);
  }

  destroy() {
    this.destroyed = true;
    this.socket?.off('call:signal', this._onSignal);
    for (const pc of this.peers.values()) pc.close();
    this.peers.clear();
    this.pending.clear();
    this.videoSenders.clear();
    this.audioSenders.clear();
    this.remoteStreams.clear();
    this.remoteDescriptions.clear();
    this.remoteOfferSeqs.clear();
    this.offering.clear();
    this.reoffer.clear();
    for (const timer of this.negotiationTimers.values()) clearTimeout(timer);
    this.negotiationTimers.clear();
    this.queues.clear();
    for (const timer of this.offerTimers.values()) clearTimeout(timer);
    this.offerTimers.clear();
    this.offerRetries.clear();
    for (const timer of this.recoverTimers.values()) clearTimeout(timer);
    this.recoverTimers.clear();
    this.connectionRetries.clear();
  }
}
