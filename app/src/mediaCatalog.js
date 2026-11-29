// Catálogo verificado de fuentes oficiales y legales.
// Heph solo abre estos sitios; no redistribuye señales ni incluye streams piratas.
const CATALOG = {
  futbolGratis: [
    {
      "country": "Global",
      "region": "Global",
      "name": "FIFA+",
      "url": "https://www.fifa.com/dazn",
      "categories": ["fútbol", "fútbol femenino", "clásicos", "documentales"],
      "kind": "gratis · ambos",
      "note": "Servicio oficial FIFA: partidos en vivo seleccionados y resúmenes/a demanda. Cuenta gratuita opcional; disponibilidad según torneo y región."
    },
    {
      "country": "Global",
      "region": "Global",
      "name": "UEFA.com",
      "url": "https://www.uefa.com/",
      "categories": ["fútbol", "Champions League", "Europa League", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Sitio oficial UEFA: vídeos, resúmenes y algunos directos de categorías femeninas y juveniles; los partidos de clubes en vivo dependen de emisores de pago."
    },
    {
      "country": "Global",
      "region": "Global",
      "name": "Premier League (sitio oficial)",
      "url": "https://www.premierleague.com/",
      "categories": ["fútbol", "Premier League", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Resúmenes y contenidos oficiales gratuitos; partidos en vivo solo a través de emisores con derechos. Registro opcional."
    },
    {
      "country": "Global",
      "region": "Global",
      "name": "LaLiga (sitio oficial)",
      "url": "https://www.laliga.com/",
      "categories": ["fútbol", "LaLiga", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Resúmenes y noticias oficiales gratis; en vivo vía emisores con derechos. Redirección regional automática."
    },
    {
      "country": "Italia",
      "region": "Europa",
      "name": "Lega Serie A (sitio oficial)",
      "url": "https://www.legaseriea.it/",
      "categories": ["fútbol", "Serie A", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Contenidos y resúmenes oficiales gratuitos; partidos en vivo mediante emisores de pago."
    },
    {
      "country": "Alemania",
      "region": "Europa",
      "name": "Bundesliga (sitio oficial)",
      "url": "https://www.bundesliga.com/",
      "categories": ["fútbol", "Bundesliga", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Resúmenes y contenidos oficiales gratuitos; en vivo vía emisores de pago."
    },
    {
      "country": "Francia",
      "region": "Europa",
      "name": "Ligue 1 (sitio oficial)",
      "url": "https://www.ligue1.com/",
      "categories": ["fútbol", "Ligue 1", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Resúmenes y contenidos oficiales gratuitos; en vivo mediante emisores de pago."
    },
    {
      "country": "Países Bajos",
      "region": "Europa",
      "name": "Eredivisie (sitio oficial)",
      "url": "https://www.eredivisie.nl/",
      "categories": ["fútbol", "Eredivisie", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Resúmenes y contenidos oficiales; en vivo vía emisores neerlandeses de pago."
    },
    {
      "country": "Estados Unidos",
      "region": "América del Norte",
      "name": "MLS (sitio oficial)",
      "url": "https://www.mlssoccer.com/",
      "categories": ["fútbol", "MLS", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Resúmenes y noticias gratis; en vivo mediante MLS Season Pass (Apple) o emisores de pago."
    },
    {
      "country": "Estados Unidos",
      "region": "América del Norte",
      "name": "NWSL (sitio oficial)",
      "url": "https://www.nwslsoccer.com/",
      "categories": ["fútbol", "fútbol femenino", "NWSL", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Resúmenes y contenidos oficiales gratuitos; en vivo vía emisores de pago según temporada."
    },
    {
      "country": "Global",
      "region": "África",
      "name": "CAF (Confederación Africana de Fútbol)",
      "url": "https://www.cafonline.com/",
      "categories": ["fútbol", "competiciones africanas", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Sitio oficial CAF: noticias, vídeos y resúmenes; en vivo según acuerdos de derechos por territorio."
    },
    {
      "country": "Global",
      "region": "Asia",
      "name": "AFC (Confederación Asiática de Fútbol)",
      "url": "https://www.the-afc.com/",
      "categories": ["fútbol", "competiciones asiáticas", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Contenidos oficiales y resúmenes; en vivo vía emisores o asociados con derechos."
    },
    {
      "country": "Estados Unidos",
      "region": "América del Norte",
      "name": "U.S. Soccer",
      "url": "https://www.ussoccer.com/",
      "categories": ["fútbol", "selecciones", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Resúmenes y contenidos oficiales de selecciones; en vivo según derechos."
    },
    {
      "country": "Canadá",
      "region": "América del Norte",
      "name": "Canada Soccer",
      "url": "https://www.canadasoccer.com/",
      "categories": ["fútbol", "selecciones", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Contenidos oficiales y resúmenes de selecciones canadienses."
    },
    {
      "country": "Australia",
      "region": "Oceanía",
      "name": "Socceroos / Football Australia",
      "url": "https://www.socceroos.com.au/",
      "categories": ["fútbol", "selecciones", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Sitio oficial de la selección australiana: noticias y resúmenes; en vivo según derechos."
    },
    {
      "country": "Nueva Zelanda",
      "region": "Oceanía",
      "name": "New Zealand Football",
      "url": "https://www.nzfootball.co.nz/",
      "categories": ["fútbol", "selecciones", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Contenidos oficiales y resúmenes de fútbol neozelandés."
    },
    {
      "country": "Irlanda",
      "region": "Europa",
      "name": "Football Association of Ireland",
      "url": "https://www.fai.ie/",
      "categories": ["fútbol", "selección", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Sitio oficial FAI: noticias y resúmenes de fútbol irlandés."
    },
    {
      "country": "Escocia",
      "region": "Europa",
      "name": "Scottish FA",
      "url": "https://www.scottishfa.co.uk/",
      "categories": ["fútbol", "selección", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Contenidos oficiales y resúmenes; redirección a versión en inglés."
    },
    {
      "country": "Alemania",
      "region": "Europa",
      "name": "DFB",
      "url": "https://www.dfb.de/",
      "categories": ["fútbol", "selección", "DFB-Pokal", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Resúmenes oficiales de selección y competiciones DFB; en vivo vía emisores."
    },
    {
      "country": "Francia",
      "region": "Europa",
      "name": "FFF",
      "url": "https://www.fff.fr/",
      "categories": ["fútbol", "selección", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Sitio oficial de la federación francesa; acceso restringido según red o región."
    },
    {
      "country": "Italia",
      "region": "Europa",
      "name": "FIGC",
      "url": "https://www.figc.it/",
      "categories": ["fútbol", "selección", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Contenidos oficiales FIGC."
    },
    {
      "country": "España",
      "region": "Europa",
      "name": "RFEF",
      "url": "https://rfef.es/",
      "categories": ["fútbol", "selección", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Sitio oficial de la federación española: noticias y resúmenes."
    },
    {
      "country": "Portugal",
      "region": "Europa",
      "name": "FPF",
      "url": "https://www.fpf.pt/",
      "categories": ["fútbol", "selección", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Sitio oficial de la federación portuguesa."
    },
    {
      "country": "Polonia",
      "region": "Europa",
      "name": "PZPN",
      "url": "https://www.pzpn.pl/",
      "categories": ["fútbol", "selección", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Contenidos oficiales de la federación polaca."
    },
    {
      "country": "India",
      "region": "Asia",
      "name": "AIFF",
      "url": "https://www.the-aiff.com/",
      "categories": ["fútbol", "selección", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Sitio oficial de la federación india: noticias, calendarios y resúmenes."
    },
    {
      "country": "Japón",
      "region": "Asia",
      "name": "J.League (sitio oficial)",
      "url": "https://www.jleague.jp/",
      "categories": ["fútbol", "J.League", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Sitio oficial de la liga japonesa: resultados y resúmenes; en vivo según emisores."
    },
    {
      "country": "Corea del Sur",
      "region": "Asia",
      "name": "K League (sitio oficial)",
      "url": "https://www.kleague.com/",
      "categories": ["fútbol", "K League", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Sitio oficial de la K League: resultados y contenidos; en vivo vía emisores."
    },
    {
      "country": "Argentina",
      "region": "América del Sur",
      "name": "DeporTV",
      "url": "https://deportv.gob.ar/",
      "categories": ["fútbol", "deportes", "en vivo", "resúmenes"],
      "kind": "gratis · ambos",
      "note": "Canal público deportivo argentino: fútbol en vivo y resúmenes. Sin registro; disponibilidad según país."
    },
    {
      "country": "Argentina",
      "region": "América del Sur",
      "name": "TV Pública / Canal 7",
      "url": "https://www.canal7.com.ar/",
      "categories": ["fútbol", "deportes", "en vivo"],
      "kind": "gratis · ambos",
      "note": "Emisora pública argentina; transmisiones y resúmenes deportivos según programación."
    },
    {
      "country": "Brasil",
      "region": "América del Sur",
      "name": "TV Brasil",
      "url": "https://tvbrasil.ebc.com.br/",
      "categories": ["fútbol", "deportes", "en vivo", "resúmenes"],
      "kind": "gratis · ambos",
      "note": "Emisora pública brasileña: señal en vivo y contenidos deportivos. Sin registro."
    },
    {
      "country": "Brasil",
      "region": "América del Sur",
      "name": "Globo.com / ge",
      "url": "https://www.globo.com/",
      "categories": ["fútbol", "resúmenes", "noticias"],
      "kind": "gratis · resúmenes",
      "note": "Cobertura y resúmenes gratuitos; partidos en vivo vía Globoplay con plan de pago."
    },
    {
      "country": "Chile",
      "region": "América del Sur",
      "name": "TVN",
      "url": "https://www.tvn.cl/",
      "categories": ["fútbol", "deportes", "en vivo", "resúmenes"],
      "kind": "gratis · ambos",
      "note": "Televisión Nacional de Chile: fútbol y deportes en vivo y resúmenes según programación."
    },
    {
      "country": "Chile",
      "region": "América del Sur",
      "name": "Canal 13",
      "url": "https://www.13.cl/",
      "categories": ["fútbol", "deportes", "en vivo", "resúmenes"],
      "kind": "gratis · ambos",
      "note": "Emisor chileno con señal web y resúmenes deportivos. Registro opcional."
    },
    {
      "country": "Chile",
      "region": "América del Sur",
      "name": "Chilevisión",
      "url": "https://www.chilevision.cl/",
      "categories": ["fútbol", "deportes", "en vivo", "resúmenes"],
      "kind": "gratis · ambos",
      "note": "Señal abierta chilena con fútbol y resúmenes según derechos."
    },
    {
      "country": "Chile",
      "region": "América del Sur",
      "name": "ANFP",
      "url": "https://www.anfp.cl/",
      "categories": ["fútbol", "selección", "Primera División", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Sitio oficial de la ANFP: contenidos y resúmenes del fútbol chileno."
    },
    {
      "country": "Colombia",
      "region": "América del Sur",
      "name": "RTVC Play",
      "url": "https://rtvcplay.co/",
      "categories": ["fútbol", "deportes", "en vivo", "resúmenes"],
      "kind": "gratis · ambos",
      "note": "Plataforma pública colombiana: señal en vivo y contenidos deportivos según programación. Registro gratuito opcional."
    },
    {
      "country": "América Latina",
      "region": "América Latina",
      "name": "Claro Sports",
      "url": "https://www.clarosports.com/",
      "categories": ["fútbol", "deportes", "en vivo", "resúmenes"],
      "kind": "gratis · ambos",
      "note": "Plataforma oficial Claro con eventos deportivos en vivo y resúmenes; cuenta gratuita requerida en algunas regiones."
    },
    {
      "country": "México",
      "region": "América del Norte",
      "name": "Canal 22",
      "url": "https://www.canal22.org.mx/",
      "categories": ["fútbol", "deportes", "cultura", "en vivo"],
      "kind": "gratis · ambos",
      "note": "Canal público mexicano: señal en vivo y espacios deportivos y futbolísticos según programación."
    },
    {
      "country": "México",
      "region": "América del Norte",
      "name": "FMF",
      "url": "https://fmf.mx/",
      "categories": ["fútbol", "selección", "resúmenes"],
      "kind": "gratis · resúmenes",
      "note": "Sitio oficial de la federación mexicana: resúmenes y contenido de selecciones."
    },
    {
      "country": "México",
      "region": "América del Norte",
      "name": "TUDN",
      "url": "https://www.tudn.com/",
      "categories": ["fútbol", "resúmenes", "noticias"],
      "kind": "gratis · resúmenes",
      "note": "Resúmenes y noticias gratuitos; la mayoría de los partidos en vivo son de pago o televisión de paga."
    },
    {
      "country": "Estados Unidos / América Latina",
      "region": "América del Norte",
      "name": "Telemundo Deportes",
      "url": "https://www.telemundo.com/deportes",
      "categories": ["fútbol", "resúmenes", "noticias"],
      "kind": "gratis · resúmenes",
      "note": "Resúmenes y noticias gratuitos en español; en vivo vía emisores o servicios con derechos."
    },
    {
      "country": "Costa Rica",
      "region": "América Central",
      "name": "Teletica",
      "url": "https://www.teletica.com/",
      "categories": ["fútbol", "deportes", "en vivo", "resúmenes"],
      "kind": "gratis · ambos",
      "note": "Emisora costarricense: señal y resúmenes deportivos según programación."
    },
    {
      "country": "Bolivia",
      "region": "América del Sur",
      "name": "Bolivia TV",
      "url": "https://www.boliviatv.bo/",
      "categories": ["fútbol", "deportes", "en vivo"],
      "kind": "gratis · ambos",
      "note": "Emisora pública boliviana: señal en vivo y contenidos deportivos. Sin registro."
    },
    {
      "country": "Perú",
      "region": "América del Sur",
      "name": "TV Perú",
      "url": "https://www.tvperu.gob.pe/",
      "categories": ["fútbol", "deportes", "en vivo", "resúmenes"],
      "kind": "gratis · ambos",
      "note": "Emisora pública peruana; dominio oficial con acceso restringido según red o región."
    },
    {
      "country": "España",
      "region": "Europa",
      "name": "RTVE Play",
      "url": "https://www.rtve.es/play/",
      "categories": ["fútbol", "deportes", "series", "noticias", "documentales", "infantil"],
      "kind": "gratis · ambos",
      "note": "Resúmenes y algunas emisiones deportivas en vivo. Registro opcional; catálogo internacional limitado."
    },
    {
      "country": "Portugal",
      "region": "Europa",
      "name": "RTP Play",
      "url": "https://www.rtp.pt/play/",
      "categories": ["fútbol", "deportes", "series", "noticias", "infantil"],
      "kind": "gratis · ambos",
      "note": "Resúmenes y algunas transmisiones deportivas en vivo. Cuenta gratuita opcional."
    },
    {
      "country": "Reino Unido",
      "region": "Europa",
      "name": "BBC iPlayer",
      "url": "https://www.bbc.co.uk/iplayer",
      "categories": ["fútbol", "deportes", "series", "películas", "noticias", "documentales", "infantil"],
      "kind": "gratis · ambos",
      "note": "Fútbol en vivo seleccionado y resúmenes. Requiere cuenta BBC y licencia de TV; disponible en Reino Unido."
    },
    {
      "country": "Reino Unido",
      "region": "Europa",
      "name": "ITVX",
      "url": "https://www.itv.com/",
      "categories": ["fútbol", "deportes", "series", "películas", "noticias", "entretenimiento"],
      "kind": "gratis · ambos",
      "note": "Resúmenes y algunas emisiones deportivas en vivo. Registro gratuito; disponible en Reino Unido."
    },
    {
      "country": "Reino Unido",
      "region": "Europa",
      "name": "Channel 4",
      "url": "https://www.channel4.com/",
      "categories": ["fútbol", "deportes", "series", "películas", "noticias", "documentales"],
      "kind": "gratis · resúmenes",
      "note": "Resúmenes deportivos y contenido bajo demanda gratuito. Registro gratuito para VOD."
    },
    {
      "country": "Irlanda",
      "region": "Europa",
      "name": "RTÉ Player",
      "url": "https://www.rte.ie/player/",
      "categories": ["fútbol", "deportes", "series", "noticias", "entretenimiento", "infantil"],
      "kind": "gratis · ambos",
      "note": "Deportes en vivo y resúmenes según programación. Registro opcional."
    },
    {
      "country": "Francia",
      "region": "Europa",
      "name": "France.tv",
      "url": "https://www.france.tv/",
      "categories": ["fútbol", "deportes", "series", "películas", "noticias", "documentales", "infantil"],
      "kind": "gratis · ambos",
      "note": "Resúmenes y algunas emisiones deportivas en vivo. Sin registro obligatorio."
    },
    {
      "country": "Alemania",
      "region": "Europa",
      "name": "ARD Mediathek / Sportschau",
      "url": "https://www.ardmediathek.de/",
      "categories": ["fútbol", "deportes", "series", "películas", "noticias", "documentales", "infantil"],
      "kind": "gratis · ambos",
      "note": "Resúmenes de Bundesliga y algunos directos deportivos. Sin registro. Complemento: sportschau.de."
    },
    {
      "country": "Alemania",
      "region": "Europa",
      "name": "ZDF",
      "url": "https://www.zdf.de/",
      "categories": ["fútbol", "deportes", "series", "películas", "noticias", "documentales", "infantil"],
      "kind": "gratis · resúmenes",
      "note": "Resúmenes y magazines deportivos; sin registro."
    },
    {
      "country": "Italia",
      "region": "Europa",
      "name": "RaiPlay",
      "url": "https://www.raiplay.it/",
      "categories": ["fútbol", "deportes", "series", "películas", "noticias", "documentales", "infantil"],
      "kind": "gratis · ambos",
      "note": "Resúmenes y algunas transmisiones deportivas. Registro gratuito opcional."
    },
    {
      "country": "Países Bajos",
      "region": "Europa",
      "name": "NOS / NPO Start",
      "url": "https://www.nos.nl/",
      "categories": ["fútbol", "deportes", "noticias", "resúmenes", "en vivo"],
      "kind": "gratis · ambos",
      "note": "Resúmenes de Eredivisie y señales deportivas en vivo; también en npo.nl/start. Sin registro."
    },
    {
      "country": "Bélgica",
      "region": "Europa",
      "name": "Sporza / VRT MAX",
      "url": "https://sporza.be/",
      "categories": ["fútbol", "deportes", "resúmenes", "en vivo"],
      "kind": "gratis · ambos",
      "note": "Resúmenes y directos deportivos de VRT; también en vrt.be/vrtmax. Sin registro."
    },
    {
      "country": "Bélgica",
      "region": "Europa",
      "name": "Auvio (RTBF)",
      "url": "https://auvio.rtbf.be/",
      "categories": ["fútbol", "deportes", "series", "noticias", "documentales", "infantil"],
      "kind": "gratis · ambos",
      "note": "Contenidos en vivo y bajo demanda de RTBF, con deportes. Registro gratuito opcional."
    },
    {
      "country": "Suiza",
      "region": "Europa",
      "name": "RTS Play",
      "url": "https://www.rts.ch/play/tv",
      "categories": ["fútbol", "deportes", "series", "noticias", "documentales", "infantil"],
      "kind": "gratis · ambos",
      "note": "Resúmenes y contenidos deportivos en vivo. Sin registro."
    },
    {
      "country": "Suiza",
      "region": "Europa",
      "name": "SRF Play",
      "url": "https://www.srf.ch/play/tv",
      "categories": ["fútbol", "deportes", "series", "noticias", "documentales", "infantil"],
      "kind": "gratis · ambos",
      "note": "Resúmenes y directos deportivos. Sin registro."
    },
    {
      "country": "Suiza",
      "region": "Europa",
      "name": "RSI Play",
      "url": "https://www.rsi.ch/play/tv",
      "categories": ["fútbol", "deportes", "series", "noticias", "documentales", "infantil"],
      "kind": "gratis · ambos",
      "note": "Contenidos en vivo y bajo demanda en italiano, con deportes."
    },
    {
      "country": "Austria",
      "region": "Europa",
      "name": "ORF ON",
      "url": "https://on.orf.at/",
      "categories": ["fútbol", "deportes", "series", "películas", "noticias", "documentales", "infantil"],
      "kind": "gratis · ambos",
      "note": "Señal en vivo, reposiciones y clips deportivos; fútbol según derechos. Sin registro."
    },
    {
      "country": "Polonia",
      "region": "Europa",
      "name": "TVP Sport",
      "url": "https://sport.tvp.pl/",
      "categories": ["fútbol", "deportes", "en vivo", "resúmenes"],
      "kind": "gratis · ambos",
      "note": "Emisión deportiva pública en vivo y resúmenes. Sin registro."
    },
    {
      "country": "Hungría",
      "region": "Europa",
      "name": "M4 Sport / MediaKlikk",
      "url": "https://mediaklikk.hu/m4-sport/",
      "categories": ["fútbol", "deportes", "en vivo", "resúmenes"],
      "kind": "gratis · ambos",
      "note": "Canal deportivo público húngaro: fútbol en vivo y resúmenes. Sin registro."
    },
    {
      "country": "Chequia",
      "region": "Europa",
      "name": "ČT sport / iVysílání",
      "url": "https://www.ceskatelevize.cz/ivysilani/",
      "categories": ["fútbol", "deportes", "series", "películas", "noticias", "documentales", "infantil"],
      "kind": "gratis · ambos",
      "note": "Televisión pública checa: directos deportivos y archivo. Sin registro."
    },
    {
      "country": "Serbia",
      "region": "Europa",
      "name": "RTS Planeta",
      "url": "https://rtsplaneta.rs/",
      "categories": ["fútbol", "deportes", "series", "películas", "noticias", "documentales", "infantil"],
      "kind": "gratis · ambos",
      "note": "Plataforma pública serbia con señales en vivo y VOD. Registro gratuito opcional."
    },
    {
      "country": "Croacia",
      "region": "Europa",
      "name": "HRT",
      "url": "https://www.hrt.hr/",
      "categories": ["fútbol", "deportes", "series", "noticias", "documentales", "infantil"],
      "kind": "gratis · ambos",
      "note": "Radiotelevisión croata: deportes en vivo y resúmenes. Sin registro."
    },
    {
      "country": "Eslovenia",
      "region": "Europa",
      "name": "RTV 365",
      "url": "https://365.rtvslo.si/",
      "categories": ["fútbol", "deportes", "series", "noticias", "documentales", "infantil"],
      "kind": "gratis · ambos",
      "note": "Servicio público esloveno en vivo y bajo demanda. Sin registro."
    },
    {
      "country": "Ucrania",
      "region": "Europa",
      "name": "Suspilne Sport",
      "url": "https://suspilne.media/sport/",
      "categories": ["fútbol", "deportes", "noticias", "en vivo", "resúmenes"],
      "kind": "gratis · ambos",
      "note": "Emisora pública ucraniana: fútbol y deportes en vivo y resúmenes. Sin registro."
    },
    {
      "country": "Grecia",
      "region": "Europa",
      "name": "ERTFLIX",
      "url": "https://www.ertflix.gr/",
      "categories": ["fútbol", "deportes", "series", "películas", "noticias", "documentales", "infantil"],
      "kind": "gratis · ambos",
      "note": "Plataforma pública griega con señales en vivo y catálogo. Registro gratuito."
    },
    {
      "country": "Bulgaria",
      "region": "Europa",
      "name": "BNT",
      "url": "https://bnt.bg/",
      "categories": ["fútbol", "deportes", "series", "noticias", "documentales", "infantil"],
      "kind": "gratis · ambos",
      "note": "Televisión nacional búlgara: directos y contenidos deportivos."
    },
    {
      "country": "Israel",
      "region": "Medio Oriente",
      "name": "Kan",
      "url": "https://www.kan.org.il/",
      "categories": ["fútbol", "deportes", "series", "noticias", "documentales", "infantil"],
      "kind": "gratis · ambos",
      "note": "Corporación pública israelí: señales en vivo y VOD con deportes. Sin registro."
    },
    {
      "country": "Turquía",
      "region": "Europa / Asia",
      "name": "TRT Spor",
      "url": "https://www.trt.net.tr/",
      "categories": ["fútbol", "deportes", "en vivo", "resúmenes"],
      "kind": "gratis · ambos",
      "note": "Canal deportivo público turco; portal oficial alternativo trt.net.tr. Acceso restringido según red."
    },
    {
      "country": "Australia",
      "region": "Oceanía",
      "name": "SBS On Demand",
      "url": "https://www.sbs.com.au/ondemand/",
      "categories": ["fútbol", "deportes", "series", "películas", "noticias", "documentales", "infantil"],
      "kind": "gratis · ambos",
      "note": "Contenido gratuito en vivo y bajo demanda, con fútbol internacional y deportes. Cuenta gratuita opcional."
    },
    {
      "country": "Australia",
      "region": "Oceanía",
      "name": "ABC iview",
      "url": "https://iview.abc.net.au/",
      "categories": ["fútbol", "deportes", "series", "noticias", "documentales", "infantil"],
      "kind": "gratis · ambos",
      "note": "Emisora pública australiana: directos y VOD con deportes. Sin registro."
    },
    {
      "country": "Nueva Zelanda",
      "region": "Oceanía",
      "name": "TVNZ On Demand",
      "url": "https://www.tvnz.co.nz/",
      "categories": ["fútbol", "deportes", "series", "películas", "noticias", "entretenimiento", "infantil"],
      "kind": "gratis · ambos",
      "note": "Servicio público neozelandés con señales en vivo y bajo demanda. Cuenta gratuita opcional."
    },
    {
      "country": "Canadá",
      "region": "América del Norte",
      "name": "CBC Gem",
      "url": "https://gem.cbc.ca/",
      "categories": ["fútbol", "deportes", "series", "películas", "noticias", "documentales", "infantil"],
      "kind": "gratis · ambos",
      "note": "Plataforma pública canadiense: directos y VOD con deportes. Cuenta gratuita."
    },
    {
      "country": "Estados Unidos",
      "region": "América del Norte",
      "name": "FOX Sports (web)",
      "url": "https://www.foxsports.com/",
      "categories": ["fútbol", "deportes", "resúmenes", "noticias"],
      "kind": "gratis · resúmenes",
      "note": "Resúmenes y noticias gratis; las emisiones en vivo son de pago o cable."
    },
    {
      "country": "Estados Unidos",
      "region": "América del Norte",
      "name": "NBC Sports",
      "url": "https://www.nbcsports.com/",
      "categories": ["fútbol", "deportes", "resúmenes", "noticias"],
      "kind": "gratis · resúmenes",
      "note": "Resúmenes y clips gratuitos; en vivo vía Peacock o cable."
    },
    {
      "country": "Estados Unidos",
      "region": "América del Norte",
      "name": "CBS Sports",
      "url": "https://www.cbssports.com/",
      "categories": ["fútbol", "deportes", "resúmenes", "noticias"],
      "kind": "gratis · resúmenes",
      "note": "Resúmenes y noticias gratuitos; en vivo según derechos de pago."
    },
    {
      "country": "Estados Unidos",
      "region": "América del Norte",
      "name": "ESPN.com",
      "url": "https://www.espn.com/",
      "categories": ["fútbol", "deportes", "resúmenes", "noticias"],
      "kind": "gratis · resúmenes",
      "note": "Resúmenes y noticias gratuitos; ESPN+ y TV son de pago. Acceso restringido desde algunas redes."
    },
    {
      "country": "Sudáfrica",
      "region": "África",
      "name": "SABC+",
      "url": "https://sabc-plus.com/",
      "categories": ["fútbol", "deportes", "series", "películas", "noticias", "entretenimiento", "infantil"],
      "kind": "gratis · ambos",
      "note": "Plataforma pública sudafricana con señales en vivo y VOD, incluye deportes. Cuenta gratuita."
    },
    {
      "country": "Nigeria",
      "region": "África",
      "name": "NTA",
      "url": "https://www.nta.ng/",
      "categories": ["fútbol", "deportes", "noticias", "entretenimiento"],
      "kind": "gratis · ambos",
      "note": "Emisora pública nigeriana con señal web y contenidos deportivos."
    }
  ],
  futbolPago: [
    {
      "country": "Global",
      "region": "Global",
      "name": "DAZN",
      "url": "https://www.dazn.com/",
      "categories": ["fútbol", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Servicio de pago con dominios por país. Derechos y precios varían según región; sin métodos para evadir el pago."
    },
    {
      "country": "Global / MENA",
      "region": "Global",
      "name": "beIN SPORTS",
      "url": "https://www.beinsports.com/",
      "categories": ["fútbol", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Servicio de pago con páginas regionales. Fuerte geobloqueo; requiere suscripción."
    },
    {
      "country": "Global",
      "region": "Global",
      "name": "Eurosport / discovery+",
      "url": "https://www.eurosport.com/",
      "categories": ["fútbol", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Deportes de pago; dominio oficial con acceso restringido desde algunas redes."
    },
    {
      "country": "Global",
      "region": "Global",
      "name": "Fanatiz",
      "url": "https://fanatiz.com/",
      "categories": ["fútbol", "América Latina", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Streaming de pago especializado en fútbol sudamericano. Geobloqueo por país."
    },
    {
      "country": "Global / Europa del Norte",
      "region": "Europa",
      "name": "Viaplay",
      "url": "https://viaplay.com/",
      "categories": ["fútbol", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Servicio de pago con fútbol en países nórdicos, Países Bajos, Polonia y otros. Geobloqueo por región."
    },
    {
      "country": "Estados Unidos",
      "region": "América del Norte",
      "name": "ESPN+",
      "url": "https://www.espn.com/espnplus/",
      "categories": ["fútbol", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Servicio de pago de ESPN; resúmenes gratuitos en ESPN.com, partidos en vivo con suscripción."
    },
    {
      "country": "Estados Unidos",
      "region": "América del Norte",
      "name": "Paramount+",
      "url": "https://www.paramountplus.com/",
      "categories": ["fútbol", "Champions League", "NWSL", "en vivo"],
      "kind": "pago · suscripción",
      "note": "De pago; incluye UEFA Champions League y fútbol femenino según temporada."
    },
    {
      "country": "Estados Unidos",
      "region": "América del Norte",
      "name": "Peacock",
      "url": "https://www.peacocktv.com/",
      "categories": ["fútbol", "Premier League", "en vivo"],
      "kind": "pago · suscripción",
      "note": "De pago para Premier League y otros torneos; disponibilidad según país."
    },
    {
      "country": "Estados Unidos",
      "region": "América del Norte",
      "name": "Fubo",
      "url": "https://www.fubo.tv/",
      "categories": ["fútbol", "deportes", "TV en vivo", "en vivo"],
      "kind": "pago · suscripción",
      "note": "TV streaming de pago con canales deportivos; geobloqueo fuerte."
    },
    {
      "country": "Estados Unidos",
      "region": "América del Norte",
      "name": "Sling TV",
      "url": "https://www.sling.com/",
      "categories": ["fútbol", "deportes", "TV en vivo"],
      "kind": "pago · suscripción",
      "note": "TV streaming de pago; dominio oficial. Sin métodos de evasión."
    },
    {
      "country": "Estados Unidos",
      "region": "América del Norte",
      "name": "Hulu + Live TV",
      "url": "https://www.hulu.com/live-tv",
      "categories": ["fútbol", "deportes", "TV en vivo"],
      "kind": "pago · suscripción",
      "note": "Plan de pago integrado en Disney+."
    },
    {
      "country": "Estados Unidos",
      "region": "América del Norte",
      "name": "YouTube TV",
      "url": "https://tv.youtube.com/",
      "categories": ["fútbol", "deportes", "TV en vivo"],
      "kind": "pago · suscripción",
      "note": "TV streaming de pago con canales deportivos; disponibilidad por país."
    },
    {
      "country": "Estados Unidos",
      "region": "América del Norte",
      "name": "GOALTV",
      "url": "https://www.goltv.com/",
      "categories": ["fútbol", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Servicio de pago de fútbol; dominio oficial con disponibilidad por región."
    },
    {
      "country": "Global / Estados Unidos",
      "region": "América del Norte",
      "name": "MLS Season Pass (Apple)",
      "url": "https://www.mlssoccer.com/season-pass",
      "categories": ["fútbol", "MLS", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Pase de pago de la MLS; página oficial de la liga."
    },
    {
      "country": "Estados Unidos",
      "region": "América del Norte",
      "name": "beIN SPORTS EE. UU.",
      "url": "https://www.beinsports.com/us/en/",
      "categories": ["fútbol", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "De pago; geobloqueo a Estados Unidos."
    },
    {
      "country": "Estados Unidos",
      "region": "América del Norte",
      "name": "FOX Sports (señal de TV)",
      "url": "https://www.foxsports.com/",
      "categories": ["fútbol", "deportes", "TV en vivo"],
      "kind": "pago · cable/satélite",
      "note": "La señal en vivo requiere proveedor de pago; la web publica resúmenes gratuitos."
    },
    {
      "country": "Canadá",
      "region": "América del Norte",
      "name": "TSN",
      "url": "https://www.tsn.ca/",
      "categories": ["fútbol", "deportes", "en vivo"],
      "kind": "pago · suscripción/cable",
      "note": "Emisor deportivo canadiense de pago; resúmenes parciales gratuitos."
    },
    {
      "country": "Canadá",
      "region": "América del Norte",
      "name": "Sportsnet",
      "url": "https://www.sportsnet.ca/",
      "categories": ["fútbol", "deportes", "en vivo"],
      "kind": "pago · suscripción/cable",
      "note": "Emisor deportivo canadiense de pago (Sportsnet+); geobloqueo Canadá."
    },
    {
      "country": "Canadá",
      "region": "América del Norte",
      "name": "Fubo Canadá",
      "url": "https://www.fubo.ca/",
      "categories": ["fútbol", "deportes", "TV en vivo"],
      "kind": "pago · suscripción",
      "note": "TV streaming de pago en Canadá; dominio oficial."
    },
    {
      "country": "Reino Unido",
      "region": "Europa",
      "name": "Sky Sports",
      "url": "https://www.skysports.com/",
      "categories": ["fútbol", "Premier League", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Emisor deportivo de pago; requiere Sky o NOW. Resúmenes web gratuitos limitados."
    },
    {
      "country": "Reino Unido",
      "region": "Europa",
      "name": "NOW",
      "url": "https://www.nowtv.com/",
      "categories": ["fútbol", "Sky Sports", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Pase de pago para Sky Sports sin contrato largo; geobloqueo Reino Unido."
    },
    {
      "country": "Reino Unido",
      "region": "Europa",
      "name": "TNT Sports",
      "url": "https://www.tntsports.co.uk/",
      "categories": ["fútbol", "Champions League", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "De pago; dominio oficial con acceso restringido desde algunas redes."
    },
    {
      "country": "Reino Unido",
      "region": "Europa",
      "name": "Premier Sports",
      "url": "https://www.premiersports.com/",
      "categories": ["fútbol", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Emisor de pago con fútbol internacional; redirección regional."
    },
    {
      "country": "España",
      "region": "Europa",
      "name": "Movistar Plus+",
      "url": "https://www.movistarplus.es/",
      "categories": ["fútbol", "LaLiga", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Plataforma de pago con LaLiga y Champions League. Geobloqueo España."
    },
    {
      "country": "España",
      "region": "Europa",
      "name": "DAZN España",
      "url": "https://www.dazn.com/es-ES/home",
      "categories": ["fútbol", "LaLiga", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Oferta de pago de DAZN en España; derechos según temporada."
    },
    {
      "country": "Portugal",
      "region": "Europa",
      "name": "Sport TV",
      "url": "https://www.sporttv.pt/",
      "categories": ["fútbol", "Liga Portugal", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Emisor de pago portugués; geobloqueo Portugal."
    },
    {
      "country": "Francia",
      "region": "Europa",
      "name": "Canal+",
      "url": "https://www.canalplus.com/",
      "categories": ["fútbol", "Ligue 1", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Servicio de pago francés; dominio oficial con acceso restringido desde algunas redes."
    },
    {
      "country": "Italia",
      "region": "Europa",
      "name": "Sky Sport Italia",
      "url": "https://sport.sky.it/",
      "categories": ["fútbol", "Serie A", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Emisor italiano de pago."
    },
    {
      "country": "Italia",
      "region": "Europa",
      "name": "DAZN Italia",
      "url": "https://www.dazn.com/it-IT/home",
      "categories": ["fútbol", "Serie A", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Oferta de pago en Italia; derechos según temporada."
    },
    {
      "country": "Alemania",
      "region": "Europa",
      "name": "DAZN Alemania",
      "url": "https://www.dazn.com/de-DE/home",
      "categories": ["fútbol", "Bundesliga", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Oferta de pago en Alemania; derechos según temporada."
    },
    {
      "country": "Alemania",
      "region": "Europa",
      "name": "Sky Sport Deutschland",
      "url": "https://www.sky.de/sport/",
      "categories": ["fútbol", "Bundesliga", "Champions League", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Emisor alemán de pago; acceso restringido desde algunas redes."
    },
    {
      "country": "Alemania",
      "region": "Europa",
      "name": "MagentaSport",
      "url": "https://www.magentasport.de/",
      "categories": ["fútbol", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Servicio de pago de Deutsche Telekom con deportes y fútbol. Geobloqueo Alemania."
    },
    {
      "country": "Dinamarca",
      "region": "Europa",
      "name": "TV 2 Sport",
      "url": "https://tv2.dk/",
      "categories": ["fútbol", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Emisor danés con paquetes deportivos de pago. Geobloqueo Dinamarca."
    },
    {
      "country": "Noruega",
      "region": "Europa",
      "name": "TV 2 Norge",
      "url": "https://www.tv2.no/",
      "categories": ["fútbol", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "TV 2 Noruega: deportes y fútbol en vivo de pago. Geobloqueo Noruega."
    },
    {
      "country": "Suecia",
      "region": "Europa",
      "name": "TV4 Play / C More",
      "url": "https://www.tv4play.se/",
      "categories": ["fútbol", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "C More integrado en TV4 Play; los derechos deportivos requieren plan de pago."
    },
    {
      "country": "Países Bajos",
      "region": "Europa",
      "name": "ESPN Países Bajos",
      "url": "https://www.espn.nl/",
      "categories": ["fútbol", "Eredivisie", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Emisor neerlandés de pago; geobloqueo Países Bajos."
    },
    {
      "country": "Polonia",
      "region": "Europa",
      "name": "Canal+ Polska",
      "url": "https://www.canalplus.pl/",
      "categories": ["fútbol", "Ekstraklasa", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Servicio polaco de pago."
    },
    {
      "country": "Grecia",
      "region": "Europa",
      "name": "Cosmote Sport",
      "url": "https://www.telekom.gr/",
      "categories": ["fútbol", "Super League", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Cosmote Sport integrado en el portal Telekom. De pago; geobloqueo Grecia."
    },
    {
      "country": "Turquía",
      "region": "Europa / Asia",
      "name": "beIN Sports Turquía",
      "url": "https://www.beinsports.com/tr-tr/home",
      "categories": ["fútbol", "Süper Lig", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "De pago; geobloqueo Turquía."
    },
    {
      "country": "Australia",
      "region": "Oceanía",
      "name": "Stan Sport",
      "url": "https://www.stan.com.au/sport",
      "categories": ["fútbol", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Complemento deportivo de pago de Stan; geobloqueo Australia."
    },
    {
      "country": "Australia",
      "region": "Oceanía",
      "name": "Foxtel",
      "url": "https://www.foxtel.com.au/",
      "categories": ["fútbol", "deportes", "TV en vivo"],
      "kind": "pago · suscripción",
      "note": "TV de pago australiana; dominio oficial."
    },
    {
      "country": "Australia",
      "region": "Oceanía",
      "name": "Paramount+ Australia",
      "url": "https://www.paramountplus.com/au/",
      "categories": ["fútbol", "A-League", "Champions League", "en vivo"],
      "kind": "pago · suscripción",
      "note": "De pago; redirección regional."
    },
    {
      "country": "Nueva Zelanda",
      "region": "Oceanía",
      "name": "Sky Sport Now",
      "url": "https://www.skysportnow.co.nz/",
      "categories": ["fútbol", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Streaming de pago de Sky Sport NZ; geobloqueo Nueva Zelanda."
    },
    {
      "country": "Japón",
      "region": "Asia",
      "name": "DAZN Japón",
      "url": "https://www.dazn.com/ja-JP/home",
      "categories": ["fútbol", "J.League", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "De pago en Japón; geobloqueo por país."
    },
    {
      "country": "Corea del Sur",
      "region": "Asia",
      "name": "SPOTV NOW",
      "url": "https://www.spotvnow.com/",
      "categories": ["fútbol", "K League", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Servicio deportivo de pago coreano; geobloqueo por región."
    },
    {
      "country": "India",
      "region": "Asia",
      "name": "JioHotstar",
      "url": "https://www.hotstar.com/",
      "categories": ["fútbol", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Los derechos deportivos principales requieren plan de pago."
    },
    {
      "country": "India",
      "region": "Asia",
      "name": "FanCode",
      "url": "https://www.fancode.com/",
      "categories": ["fútbol", "deportes", "en vivo"],
      "kind": "pago · suscripción/PPV",
      "note": "Plataforma india de pago o PPV para fútbol y otros deportes."
    },
    {
      "country": "Medio Oriente / Norte de África",
      "region": "Medio Oriente",
      "name": "Shahid",
      "url": "https://shahid.mbc.net/",
      "categories": ["fútbol", "deportes", "series", "películas", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Servicio MBC con planes de pago; el contenido deportivo depende del paquete y la región."
    },
    {
      "country": "Sudáfrica",
      "region": "África",
      "name": "SuperSport",
      "url": "https://supersport.com/",
      "categories": ["fútbol", "deportes", "en vivo"],
      "kind": "pago · suscripción/cable",
      "note": "Emisor deportivo sudafricano de pago; geobloqueo África subsahariana."
    },
    {
      "country": "África subsahariana",
      "region": "África",
      "name": "DStv",
      "url": "https://www.dstv.com/",
      "categories": ["fútbol", "deportes", "TV en vivo"],
      "kind": "pago · suscripción",
      "note": "Plataforma satelital y streaming de pago; geobloqueo por país africano."
    },
    {
      "country": "África",
      "region": "África",
      "name": "Canal+ Afrique",
      "url": "https://www.canalplus-afrique.com/",
      "categories": ["fútbol", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Servicio de pago de Canal+ en África; dominio oficial."
    },
    {
      "country": "África",
      "region": "África",
      "name": "StarTimes",
      "url": "https://www.startimes.com/",
      "categories": ["fútbol", "deportes", "TV en vivo"],
      "kind": "pago · suscripción",
      "note": "Plataforma de TV de pago en África; geobloqueo por país."
    },
    {
      "country": "África Oriental",
      "region": "África",
      "name": "Azam Sports",
      "url": "https://www.azamsports.com/",
      "categories": ["fútbol", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Servicio de pago de Azam TV; geobloqueo África Oriental."
    },
    {
      "country": "América Latina",
      "region": "América Latina",
      "name": "Disney+ (ESPN LatAm)",
      "url": "https://www.disneyplus.com/",
      "categories": ["fútbol", "ESPN", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "En América Latina, ESPN se distribuye dentro de Disney+; requiere suscripción de pago."
    },
    {
      "country": "América Latina",
      "region": "América Latina",
      "name": "DirecTV Go",
      "url": "https://www.directvgo.com/",
      "categories": ["fútbol", "deportes", "TV en vivo"],
      "kind": "pago · suscripción",
      "note": "TV streaming de pago; redirección regional."
    },
    {
      "country": "Argentina",
      "region": "América del Sur",
      "name": "TyC Sports",
      "url": "https://www.tycsports.com/",
      "categories": ["fútbol", "deportes", "en vivo"],
      "kind": "pago · suscripción/cable",
      "note": "La señal en vivo es de pago; la web publica resúmenes y noticias gratis."
    },
    {
      "country": "Colombia",
      "region": "América del Sur",
      "name": "Win Sports",
      "url": "https://www.winsports.co/",
      "categories": ["fútbol", "Liga BetPlay", "deportes", "en vivo"],
      "kind": "pago · suscripción/cable",
      "note": "Emisor deportivo colombiano de pago; geobloqueo Colombia."
    },
    {
      "country": "Chile",
      "region": "América del Sur",
      "name": "TNT Sports Chile",
      "url": "https://tntsports.cl/",
      "categories": ["fútbol", "Primera División", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Señal deportiva de pago en Chile; dominio oficial."
    },
    {
      "country": "Brasil",
      "region": "América del Sur",
      "name": "Premiere",
      "url": "https://www.premiere.com.br/",
      "categories": ["fútbol", "Brasileirão", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Servicio de pago del fútbol brasileño; geobloqueo Brasil."
    },
    {
      "country": "Brasil",
      "region": "América del Sur",
      "name": "Globoplay",
      "url": "https://globoplay.globo.com/",
      "categories": ["fútbol", "Brasileirão", "deportes", "series", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Tiene capa gratuita, pero el fútbol en vivo requiere plan de pago. Geobloqueo Brasil."
    },
    {
      "country": "Paraguay / Bolivia",
      "region": "América del Sur",
      "name": "Tigo Sports",
      "url": "https://www.tigosports.com.py/",
      "categories": ["fútbol", "deportes", "en vivo"],
      "kind": "pago · suscripción",
      "note": "Emisor deportivo de pago de Tigo; geobloqueo por país."
    },
    {
      "country": "Global",
      "region": "Global",
      "name": "Premier League (emisores oficiales de pago)",
      "url": "https://www.premierleague.com/broadcast",
      "categories": ["fútbol", "Premier League", "derechos de emisión"],
      "kind": "pago · sitio oficial",
      "note": "Sitio oficial que dirige a los emisores con derechos de pago por territorio; resúmenes gratis disponibles."
    },
    {
      "country": "Global",
      "region": "Global",
      "name": "LaLiga (emisores oficiales de pago)",
      "url": "https://www.laliga.com/en-GB/broadcast",
      "categories": ["fútbol", "LaLiga", "derechos de emisión"],
      "kind": "pago · sitio oficial",
      "note": "Sitio oficial con información de derechos y enlaces a emisores de pago; en vivo no es gratuito."
    }
  ],
  gratisMundo: [
    {
      "country": "Global",
      "region": "Global",
      "name": "Pluto TV",
      "url": "https://pluto.tv/",
      "categories": ["series", "películas", "noticias", "entretenimiento", "deportes", "infantil", "documentales"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Canales FAST y VOD legales; sin registro; disponibilidad según región."
    },
    {
      "country": "Global",
      "region": "Global",
      "name": "Tubi",
      "url": "https://tubitv.com/",
      "categories": ["series", "películas", "documentales", "infantil", "deportes", "noticias"],
      "kind": "gratis · bajo demanda + en vivo",
      "note": "Cuenta gratuita opcional; catálogo con anuncios; geobloqueo según país."
    },
    {
      "country": "Global",
      "region": "Global",
      "name": "Plex",
      "url": "https://watch.plex.tv/",
      "categories": ["series", "películas", "noticias", "deportes", "documentales", "infantil"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Canales en vivo y VOD gratuitos con anuncios; registro gratuito opcional."
    },
    {
      "country": "Estados Unidos",
      "region": "América del Norte",
      "name": "The Roku Channel",
      "url": "https://therokuchannel.roku.com/",
      "categories": ["series", "películas", "noticias", "entretenimiento", "deportes", "infantil"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Principalmente Estados Unidos; sin registro; geobloqueo fuerte."
    },
    {
      "country": "Estados Unidos",
      "region": "América del Norte",
      "name": "Xumo Play",
      "url": "https://www.xumo.com/",
      "categories": ["series", "películas", "noticias", "entretenimiento", "deportes", "infantil"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Servicio FAST gratuito de Comcast y NBCUniversal; Estados Unidos; sin registro."
    },
    {
      "country": "Estados Unidos",
      "region": "América del Norte",
      "name": "Crackle",
      "url": "https://crackle.com/",
      "categories": ["series", "películas", "documentales"],
      "kind": "gratis · bajo demanda",
      "note": "Dominio oficial; disponibilidad según país y red."
    },
    {
      "country": "Global",
      "region": "Global",
      "name": "Prime Video (títulos gratis con anuncios, ex-Freevee)",
      "url": "https://www.primevideo.com/",
      "categories": ["series", "películas", "documentales", "entretenimiento", "deportes"],
      "kind": "gratis · bajo demanda",
      "note": "Títulos marcados como gratis sin suscripción Prime; requiere cuenta Amazon; geobloqueo por país."
    },
    {
      "country": "Estados Unidos",
      "region": "América del Norte",
      "name": "Fandango at Home (ex-Vudu, sección gratuita)",
      "url": "https://www.fandangoathome.com/",
      "categories": ["series", "películas", "documentales", "infantil"],
      "kind": "gratis · bajo demanda",
      "note": "Sección gratuita con anuncios; registro gratuito; disponibilidad según país."
    },
    {
      "country": "Reino Unido",
      "region": "Europa",
      "name": "BBC iPlayer",
      "url": "https://www.bbc.co.uk/iplayer",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Cuenta BBC y licencia de TV requeridas; geobloqueo Reino Unido."
    },
    {
      "country": "Reino Unido",
      "region": "Europa",
      "name": "ITVX",
      "url": "https://www.itv.com/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Registro gratuito; geobloqueo Reino Unido."
    },
    {
      "country": "Reino Unido",
      "region": "Europa",
      "name": "Channel 4",
      "url": "https://www.channel4.com/",
      "categories": ["series", "películas", "noticias", "documentales", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Registro gratuito para VOD; geobloqueo Reino Unido."
    },
    {
      "country": "Irlanda",
      "region": "Europa",
      "name": "RTÉ Player",
      "url": "https://www.rte.ie/player/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Registro opcional; geobloqueo Irlanda."
    },
    {
      "country": "Gales (Reino Unido)",
      "region": "Europa",
      "name": "S4C Clic",
      "url": "https://www.s4c.cymru/clic",
      "categories": ["series", "documentales", "infantil", "deportes", "noticias"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Contenido en galés; sin registro obligatorio; geobloqueo Reino Unido."
    },
    {
      "country": "España",
      "region": "Europa",
      "name": "RTVE Play",
      "url": "https://www.rtve.es/play/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Registro opcional; catálogo internacional limitado."
    },
    {
      "country": "Cataluña (España)",
      "region": "Europa",
      "name": "3Cat / TV3",
      "url": "https://www.3cat.cat/tv3/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Emisora pública catalana; sin registro; geobloqueo España y Andorra."
    },
    {
      "country": "País Vasco (España)",
      "region": "Europa",
      "name": "ETB Player",
      "url": "https://www.eitb.eus/eu/telebista/",
      "categories": ["series", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Emisora pública vasca; sin registro; geobloqueo España."
    },
    {
      "country": "Galicia (España)",
      "region": "Europa",
      "name": "TVG",
      "url": "https://www.tvg.gal/",
      "categories": ["series", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Emisora pública gallega; geobloqueo España."
    },
    {
      "country": "Portugal",
      "region": "Europa",
      "name": "RTP Play",
      "url": "https://www.rtp.pt/play/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Registro gratuito opcional; geobloqueo Portugal."
    },
    {
      "country": "Francia",
      "region": "Europa",
      "name": "France.tv",
      "url": "https://www.france.tv/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Sin registro obligatorio; geobloqueo Francia y catálogo internacional limitado."
    },
    {
      "country": "Alemania",
      "region": "Europa",
      "name": "ARD Mediathek",
      "url": "https://www.ardmediathek.de/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Sin registro; geobloqueo Alemania."
    },
    {
      "country": "Alemania",
      "region": "Europa",
      "name": "ZDF",
      "url": "https://www.zdf.de/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Sin registro; geobloqueo Alemania."
    },
    {
      "country": "Italia",
      "region": "Europa",
      "name": "RaiPlay",
      "url": "https://www.raiplay.it/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Registro gratuito opcional; geobloqueo Italia."
    },
    {
      "country": "Países Bajos",
      "region": "Europa",
      "name": "NPO Start",
      "url": "https://npo.nl/start",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Registro gratuito opcional; geobloqueo Países Bajos."
    },
    {
      "country": "Bélgica (Flandes)",
      "region": "Europa",
      "name": "VRT MAX",
      "url": "https://www.vrt.be/vrtmax/",
      "categories": ["series", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Sin registro obligatorio; geobloqueo Bélgica."
    },
    {
      "country": "Bélgica (Valonia)",
      "region": "Europa",
      "name": "Auvio (RTBF)",
      "url": "https://auvio.rtbf.be/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Registro gratuito opcional; geobloqueo Bélgica."
    },
    {
      "country": "Suiza (francés)",
      "region": "Europa",
      "name": "RTS Play",
      "url": "https://www.rts.ch/play/tv",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Sin registro; geobloqueo Suiza."
    },
    {
      "country": "Suiza (alemán)",
      "region": "Europa",
      "name": "SRF Play",
      "url": "https://www.srf.ch/play/tv",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Sin registro; geobloqueo Suiza."
    },
    {
      "country": "Suiza (italiano)",
      "region": "Europa",
      "name": "RSI Play",
      "url": "https://www.rsi.ch/play/tv",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Sin registro; geobloqueo Suiza."
    },
    {
      "country": "Austria",
      "region": "Europa",
      "name": "ORF ON",
      "url": "https://on.orf.at/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Sin registro; geobloqueo Austria."
    },
    {
      "country": "Polonia",
      "region": "Europa",
      "name": "TVP VOD",
      "url": "https://vod.tvp.pl/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Emisora pública polaca; sin registro; geobloqueo Polonia."
    },
    {
      "country": "Chequia",
      "region": "Europa",
      "name": "ČT iVysílání",
      "url": "https://www.ceskatelevize.cz/ivysilani/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Sin registro; geobloqueo Chequia."
    },
    {
      "country": "Hungría",
      "region": "Europa",
      "name": "MediaKlikk",
      "url": "https://mediaklikk.hu/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Plataforma pública húngara; sin registro; geobloqueo Hungría."
    },
    {
      "country": "Grecia",
      "region": "Europa",
      "name": "ERTFLIX",
      "url": "https://www.ertflix.gr/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Registro gratuito; geobloqueo Grecia."
    },
    {
      "country": "Serbia",
      "region": "Europa",
      "name": "RTS Planeta",
      "url": "https://rtsplaneta.rs/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Registro gratuito opcional; geobloqueo Serbia."
    },
    {
      "country": "Croacia",
      "region": "Europa",
      "name": "HRT",
      "url": "https://www.hrt.hr/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Emisora pública croata; sin registro; geobloqueo Croacia."
    },
    {
      "country": "Eslovenia",
      "region": "Europa",
      "name": "RTV 365",
      "url": "https://365.rtvslo.si/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Sin registro; geobloqueo Eslovenia."
    },
    {
      "country": "Bulgaria",
      "region": "Europa",
      "name": "BNT",
      "url": "https://bnt.bg/",
      "categories": ["series", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Televisión nacional búlgara; geobloqueo Bulgaria."
    },
    {
      "country": "Ucrania",
      "region": "Europa",
      "name": "Suspilne",
      "url": "https://suspilne.media/",
      "categories": ["series", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Emisora pública ucraniana; sin registro; geobloqueo Ucrania."
    },
    {
      "country": "Israel",
      "region": "Medio Oriente",
      "name": "Kan",
      "url": "https://www.kan.org.il/",
      "categories": ["series", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Emisora pública israelí; sin registro; geobloqueo Israel."
    },
    {
      "country": "Turquía",
      "region": "Europa / Asia",
      "name": "TRT (portal oficial)",
      "url": "https://www.trt.net.tr/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Portal oficial de TRT con acceso a TRT İzle; geobloqueo Turquía."
    },
    {
      "country": "Dinamarca",
      "region": "Europa",
      "name": "DRTV",
      "url": "https://www.dr.dk/drtv/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Emisora pública danesa; sin registro; geobloqueo Dinamarca."
    },
    {
      "country": "Noruega",
      "region": "Europa",
      "name": "NRK TV",
      "url": "https://tv.nrk.no/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Sin registro; geobloqueo Noruega."
    },
    {
      "country": "Suecia",
      "region": "Europa",
      "name": "SVT Play",
      "url": "https://www.svtplay.se/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Sin registro; geobloqueo Suecia."
    },
    {
      "country": "Finlandia",
      "region": "Europa",
      "name": "Yle Areena",
      "url": "https://areena.yle.fi/tv",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Sin registro; geobloqueo Finlandia."
    },
    {
      "country": "Islandia",
      "region": "Europa",
      "name": "RÚV",
      "url": "https://www.ruv.is/",
      "categories": ["series", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Emisora pública islandesa; sin registro; geobloqueo Islandia."
    },
    {
      "country": "Estonia",
      "region": "Europa",
      "name": "ERR Jupiter",
      "url": "https://jupiter.err.ee/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Emisora pública estonia; sin registro; geobloqueo Estonia."
    },
    {
      "country": "Letonia",
      "region": "Europa",
      "name": "LTV / LSM",
      "url": "https://ltv.lsm.lv/",
      "categories": ["series", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Emisora pública letona; dominio oficial con acceso restringido desde algunas redes."
    },
    {
      "country": "Lituania",
      "region": "Europa",
      "name": "LRT",
      "url": "https://www.lrt.lt/",
      "categories": ["series", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Emisora pública lituana; sin registro; geobloqueo Lituania."
    },
    {
      "country": "Eslovaquia",
      "region": "Europa",
      "name": "STVR (ex-RTVS)",
      "url": "https://www.stvr.sk/",
      "categories": ["series", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Emisora pública eslovaca; sin registro; geobloqueo Eslovaquia."
    },
    {
      "country": "Australia",
      "region": "Oceanía",
      "name": "SBS On Demand",
      "url": "https://www.sbs.com.au/ondemand/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Cuenta gratuita opcional; geobloqueo Australia."
    },
    {
      "country": "Australia",
      "region": "Oceanía",
      "name": "ABC iview",
      "url": "https://iview.abc.net.au/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Sin registro; geobloqueo Australia."
    },
    {
      "country": "Nueva Zelanda",
      "region": "Oceanía",
      "name": "TVNZ On Demand",
      "url": "https://www.tvnz.co.nz/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Registro gratuito opcional; geobloqueo Nueva Zelanda."
    },
    {
      "country": "Canadá",
      "region": "América del Norte",
      "name": "CBC Gem",
      "url": "https://gem.cbc.ca/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Cuenta gratuita; geobloqueo Canadá."
    },
    {
      "country": "Canadá",
      "region": "América del Norte",
      "name": "CTV (en Crave)",
      "url": "https://www.crave.ca/en/ctv",
      "categories": ["series", "películas", "noticias", "entretenimiento", "deportes"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Contenidos CTV con publicidad en la plataforma Crave; geobloqueo Canadá."
    },
    {
      "country": "Sudáfrica",
      "region": "África",
      "name": "SABC+",
      "url": "https://sabc-plus.com/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Cuenta gratuita; geobloqueo Sudáfrica."
    },
    {
      "country": "Nigeria",
      "region": "África",
      "name": "NTA",
      "url": "https://www.nta.ng/",
      "categories": ["noticias", "series", "documentales", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Emisora pública nigeriana; geobloqueo Nigeria."
    },
    {
      "country": "Japón",
      "region": "Asia",
      "name": "NHK World-Japan",
      "url": "https://www3.nhk.or.jp/nhkworld/",
      "categories": ["noticias", "documentales", "entretenimiento", "deportes", "infantil"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Servicio internacional público japonés; sin registro; disponibilidad global con restricciones por país."
    },
    {
      "country": "Corea del Sur",
      "region": "Asia",
      "name": "Arirang TV",
      "url": "https://www.arirang.com/",
      "categories": ["noticias", "documentales", "entretenimiento", "deportes"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Emisora internacional pública coreana; sin registro; disponibilidad global."
    },
    {
      "country": "China",
      "region": "Asia",
      "name": "CGTN",
      "url": "https://www.cgtn.com/",
      "categories": ["noticias", "documentales", "entretenimiento", "deportes"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Emisora internacional pública china; sin registro; bloqueada o restringida en algunos países."
    },
    {
      "country": "Filipinas",
      "region": "Asia",
      "name": "GMA Network",
      "url": "https://www.gmanetwork.com/",
      "categories": ["series", "noticias", "entretenimiento", "infantil", "deportes"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Emisora filipina con señal y contenido gratuito; geobloqueo Filipinas."
    },
    {
      "country": "Filipinas",
      "region": "Asia",
      "name": "ABS-CBN / Kapamilya Online Live",
      "url": "https://www.abs-cbn.com/",
      "categories": ["series", "noticias", "entretenimiento", "infantil", "deportes"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Sitio oficial de ABS-CBN; señales gratuitas en vivo y catálogo; geobloqueo Filipinas."
    },
    {
      "country": "Vietnam",
      "region": "Asia",
      "name": "VTV",
      "url": "https://vtv.vn/",
      "categories": ["noticias", "series", "documentales", "entretenimiento", "deportes", "infantil"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Televisión pública vietnamita; sin registro; geobloqueo Vietnam."
    },
    {
      "country": "Tailandia",
      "region": "Asia",
      "name": "Thai PBS",
      "url": "https://www.thaipbs.or.th/home",
      "categories": ["noticias", "documentales", "infantil", "entretenimiento", "deportes"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Emisora pública tailandesa; sin registro; geobloqueo Tailandia."
    },
    {
      "country": "China",
      "region": "Asia",
      "name": "CCTV",
      "url": "https://www.cctv.com/",
      "categories": ["noticias", "documentales", "entretenimiento", "deportes", "infantil"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Emisora pública china; disponibilidad y bloqueos según país."
    },
    {
      "country": "México",
      "region": "América del Norte",
      "name": "Canal 22",
      "url": "https://www.canal22.org.mx/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Canal público mexicano; sin registro; geobloqueo México."
    },
    {
      "country": "Argentina",
      "region": "América del Sur",
      "name": "DeporTV",
      "url": "https://deportv.gob.ar/",
      "categories": ["deportes", "fútbol", "noticias", "en vivo", "documentales"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Canal público deportivo; sin registro; geobloqueo Argentina."
    },
    {
      "country": "Brasil",
      "region": "América del Sur",
      "name": "TV Brasil",
      "url": "https://tvbrasil.ebc.com.br/",
      "categories": ["noticias", "documentales", "series", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Emisora pública brasileña; sin registro; geobloqueo Brasil."
    },
    {
      "country": "Colombia",
      "region": "América del Sur",
      "name": "RTVC Play",
      "url": "https://rtvcplay.co/",
      "categories": ["series", "películas", "noticias", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Plataforma pública colombiana; registro gratuito opcional; geobloqueo Colombia."
    },
    {
      "country": "Perú",
      "region": "América del Sur",
      "name": "TV Perú",
      "url": "https://www.tvperu.gob.pe/",
      "categories": ["noticias", "series", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Emisora pública peruana; dominio oficial con acceso restringido según red o región."
    },
    {
      "country": "Bolivia",
      "region": "América del Sur",
      "name": "Bolivia TV",
      "url": "https://www.boliviatv.bo/",
      "categories": ["noticias", "series", "documentales", "infantil", "deportes", "entretenimiento"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Emisora pública boliviana; sin registro; geobloqueo Bolivia."
    },
    {
      "country": "Costa Rica",
      "region": "América Central",
      "name": "Teletica",
      "url": "https://www.teletica.com/",
      "categories": ["noticias", "series", "entretenimiento", "infantil", "deportes"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Emisora costarricense con señal web gratuita; geobloqueo Costa Rica."
    },
    {
      "country": "Emiratos Árabes Unidos",
      "region": "Medio Oriente",
      "name": "Dubai TV",
      "url": "https://www.dubaitv.ae/",
      "categories": ["noticias", "documentales", "entretenimiento", "deportes", "infantil"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Emisora pública de Dubai; sin registro; geobloqueo EAU y región."
    },
    {
      "country": "Medio Oriente / Norte de África",
      "region": "Medio Oriente",
      "name": "MBC",
      "url": "https://www.mbc.net/",
      "categories": ["series", "películas", "noticias", "entretenimiento", "infantil", "deportes"],
      "kind": "gratis · en vivo + bajo demanda",
      "note": "Contenidos gratuitos en el portal; Shahid ofrece planes de pago para el catálogo premium. Geobloqueo MENA."
    }
  ]
};

export default CATALOG;
