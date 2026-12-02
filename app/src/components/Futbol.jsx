import { useMemo, useState } from 'react';
import { CreditCard, ExternalLink, Globe2, Play, Search, Trophy, Tv2 } from 'lucide-react';
import CATALOG from '../mediaCatalog.js';
import LiveTv from './LiveTv.jsx';
import { TV_LIVE } from '../liveTv.js';
import { openExternal, youtubeIdFromUrl } from '../utils.js';

const CONTACT_URL = 'https://wa.me/5493516990418';

const SOURCES = [
  {
    name: 'FIFA+ en DAZN',
    detail: 'Partidos completos, resúmenes y transmisiones oficiales gratis con cuenta.',
    url: 'https://www.fifa.com/dazn'
  },
  {
    name: 'FIFA en YouTube',
    detail: 'Canal oficial: en vivo, resúmenes y clásicos del fútbol mundial.',
    url: 'https://www.youtube.com/@FIFA'
  },
  {
    name: 'CONMEBOL',
    detail: 'Eliminatorias y futsal sudamericano en vivo, desde el canal oficial.',
    url: 'https://www.youtube.com/@CONMEBOL'
  },
  {
    name: 'Libertadores',
    detail: 'Canal oficial de la Copa CONMEBOL Libertadores.',
    url: 'https://www.youtube.com/Libertadores'
  },
  {
    name: 'Sudamericana',
    detail: 'Canal oficial de la CONMEBOL Sudamericana.',
    url: 'https://www.youtube.com/channel/UCw7eDYHnA-2PIr-qIldYeBQ'
  },
  {
    name: 'DEPORTV',
    detail: 'El canal público de deportes de Argentina: fútbol en vivo y bajo demanda.',
    url: 'https://www.youtube.com/@canaldeportv'
  },
  {
    name: 'AFA',
    detail: 'Contenido oficial de la Selección Argentina y el fútbol argentino.',
    url: 'https://www.youtube.com/@AFA'
  },
  {
    name: 'UEFA',
    detail: 'Canal oficial de la UEFA: resúmenes y contenido de competencias europeas.',
    url: 'https://www.youtube.com/@UEFA'
  },
  {
    name: 'CAF TV',
    detail: 'Fútbol africano oficial: resúmenes y contenido de la CAF.',
    url: 'https://www.youtube.com/channel/UCr5K057x3mHroPHsNk9OiwA'
  },
  {
    name: 'AFC',
    detail: 'Canal oficial de la Confederación Asiática de Fútbol.',
    url: 'https://www.youtube.com/@theafc'
  },
  {
    name: 'CONCACAF',
    detail: 'Canal oficial de fútbol de Norteamérica, Centroamérica y el Caribe.',
    url: 'https://www.youtube.com/@CONCACAF'
  },
  {
    name: 'Olympics',
    detail: 'Canal oficial olímpico: fútbol y otros deportes en vivo y bajo demanda.',
    url: 'https://www.youtube.com/@olympics'
  }
];

const TV_SOURCES = [
  { country: 'Argentina', name: 'DEPORTV', url: 'https://deportv.gob.ar/', kind: 'En vivo y bajo demanda', note: 'Canal público de deportes de Argentina.' },
  { country: 'Argentina', name: 'AFA en YouTube', url: 'https://www.youtube.com/@AFA', kind: 'Contenido oficial', note: 'Canal oficial de la Asociación del Fútbol Argentino.' },
  { country: 'Chile', name: 'TVN', url: 'https://www.tvn.cl/', kind: 'Transmisiones y resúmenes', note: 'Televisión Nacional de Chile.' },
  { country: 'Uruguay', name: 'Canal 5 Uruguay', url: 'https://www.youtube.com/@Canal5UY', kind: 'En vivo y deportes', note: 'Canal oficial de la televisión pública uruguaya.' },
  { country: 'Perú', name: 'TV Perú', url: 'https://www.tvperu.gob.pe/', kind: 'Transmisiones y resúmenes', note: 'Canal estatal peruano.' },
  { country: 'Brasil', name: 'TV Brasil', url: 'https://tvbrasil.ebc.com.br/', kind: 'Deportes y fútbol', note: 'Canal público federal brasileño.' },
  { country: 'México', name: 'Canal 22', url: 'https://www.canal22.org.mx/', kind: 'Deportes y resúmenes', note: 'Canal público mexicano.' },
  { country: 'España', name: 'RTVE Play', url: 'https://www.rtve.es/play/', kind: 'En abierto y resúmenes', note: 'Servicio público de radio y televisión español.' },
  { country: 'Portugal', name: 'RTP Play', url: 'https://www.rtp.pt/play/', kind: 'En abierto y resúmenes', note: 'Servicio público portugués.' },
  { country: 'Francia', name: 'France.tv Sport', url: 'https://www.france.tv/sport/', kind: 'En vivo y resúmenes', note: 'Servicio público francés.' },
  { country: 'Alemania', name: 'ARD Sportschau', url: 'https://www.ardmediathek.de/sport/', kind: 'En vivo y resúmenes', note: 'Servicio público alemán.' },
  { country: 'Alemania', name: 'ZDF Sport', url: 'https://www.zdf.de/sport', kind: 'En vivo y resúmenes', note: 'Servicio público alemán.' },
  { country: 'Reino Unido', name: 'BBC Sport', url: 'https://www.bbc.com/sport/football', kind: 'En vivo parcial y resúmenes', note: 'Servicio público británico.' },
  { country: 'Reino Unido', name: 'ITV Sport', url: 'https://www.itv.com/sport', kind: 'En vivo parcial y resúmenes', note: 'Televisión abierta británica.' },
  { country: 'Italia', name: 'Rai Play', url: 'https://www.raiplay.it/', kind: 'En abierto y resúmenes', note: 'Servicio público italiano.' },
  { country: 'Países Bajos', name: 'NOS Sport', url: 'https://www.nos.nl/sport/', kind: 'En vivo y resúmenes', note: 'Servicio público neerlandés.' },
  { country: 'Suiza', name: 'SRF Sport', url: 'https://www.srf.ch/sport', kind: 'En vivo y resúmenes', note: 'Servicio público suizo.' },
  { country: 'Austria', name: 'ORF Sport', url: 'https://sport.orf.at/', kind: 'En vivo y resúmenes', note: 'Servicio público austríaco.' },
  { country: 'Polonia', name: 'TVP Sport', url: 'https://sport.tvp.pl/', kind: 'En vivo y resúmenes', note: 'Servicio público polaco.' },
  { country: 'Turquía', name: 'TRT Spor', url: 'https://www.trtspor.com.tr/', kind: 'En vivo y resúmenes', note: 'Servicio público turco.' },
  { country: 'Corea del Sur', name: 'KBS Sports', url: 'https://sports.kbs.co.kr/', kind: 'En vivo y resúmenes', note: 'Servicio público coreano.' },
  { country: 'Australia', name: 'ABC Sport', url: 'https://www.abc.net.au/sport/', kind: 'En vivo y resúmenes', note: 'Servicio público australiano.' },
  { country: 'Nueva Zelanda', name: 'TVNZ Sport', url: 'https://www.tvnz.co.nz/sport', kind: 'En vivo y resúmenes', note: 'Servicio público neozelandés.' },
  { country: 'Sudáfrica', name: 'SABC Sport', url: 'https://www.sabcsport.com/', kind: 'En vivo y resúmenes', note: 'Servicio público sudafricano.' },
  { country: 'Canadá', name: 'CBC Sports', url: 'https://www.cbc.ca/sports', kind: 'En vivo y resúmenes', note: 'Servicio público canadiense.' },
  { country: 'Estados Unidos', name: 'CBS Sports', url: 'https://www.cbssports.com/', kind: 'En vivo parcial y resúmenes', note: 'Televisión abierta estadounidense.' },
  { country: "Global", name: "FIFA+ en DAZN", url: "https://www.fifa.com/dazn", kind: "En vivo y resúmenes", note: "Servicio oficial de FIFA migrado a DAZN; gratis con registro. Puede tener exclusiones geográficas." },
  { country: "Global", name: "CONMEBOL", url: "https://www.conmebol.com/", kind: "En vivo y resúmenes", note: "Portal oficial de la Confederación Sudamericana;noticias, resultados y contenidos de sus torneos." },
  { country: "Global", name: "Libertadores · GOL español", url: "https://gol.conmebol.com/libertadores/es", kind: "En vivo y resúmenes", note: "Portal oficial de CONMEBOL; partidos en vivo según disponibilidad y resúmenes en español." },
  { country: "Global", name: "Libertadores · GOL inglés", url: "https://gol.conmebol.com/libertadores/en", kind: "En vivo y resúmenes", note: "Directos selectos y resúmenes de Libertadores con señal en inglés." },
  { country: "Global", name: "Libertadores · GOL portugués", url: "https://gol.conmebol.com/libertadores/pt-br", kind: "En vivo y resúmenes", note: "Directos selectos y resúmenes de Libertadores con señal en portugués." },
  { country: "Global", name: "Sudamericana · GOL español", url: "https://gol.conmebol.com/sudamericana/es", kind: "En vivo y resúmenes", note: "Portal oficial de CONMEBOL; partidos en vivo según disponibilidad y resúmenes en español." },
  { country: "Global", name: "Sudamericana · GOL inglés", url: "https://gol.conmebol.com/sudamericana/en", kind: "En vivo y resúmenes", note: "Directos selectos y resúmenes de Sudamericana con señal en inglés." },
  { country: "Global", name: "UEFA.tv", url: "https://www.uefa.tv/", kind: "En vivo y resúmenes", note: "Plataforma oficial UEFA con registro gratuito; directos de fútbol juvenil, femenino y futsal. La Champions no se emite en vivo acá." },
  { country: "Global", name: "CAF", url: "https://www.cafonline.com/", kind: "En vivo y resúmenes", note: "Sitio oficial de la Confederación Africana; enlaces de transmisión, resultados y vídeos oficiales." },
  { country: "Global", name: "AFC", url: "https://www.the-afc.com/", kind: "En vivo y resúmenes", note: "Sitio oficial de la Confederación Asiática; directos y vídeos según competición." },
  { country: "Global", name: "AFC Champions League · Vídeos", url: "https://www.the-afc.com/en/club/afc_champions_league/videos.html", kind: "Solo resúmenes", note: "Sección oficial de vídeos: resúmenes, clips y contenidos destacados gratuitos." },
  { country: "Global", name: "Concacaf", url: "https://www.concacaf.com/", kind: "En vivo y resúmenes", note: "Portal oficial de Norteamérica, Centroamérica y el Caribe; directos y resúmenes según competición." },
  { country: "Global", name: "Concacaf YouTube", url: "https://www.youtube.com/concacaf", kind: "En vivo y resúmenes", note: "Canal oficial de Concacaf; transmisiones en vivo y resúmenes gratuitos." },
  { country: "Global", name: "Olympic Channel", url: "https://www.olympics.com/en/olympic-channel", kind: "En vivo y resúmenes", note: "Canal oficial del COI; fútbol en resúmenes, reposiciones y algunos directos. Puede pedir registro gratuito." },
  { country: "Global", name: "Olympics · Football", url: "https://www.olympics.com/en/sports/football", kind: "Solo resúmenes", note: "Sección oficial de fútbol olímpico; resultados, noticias y vídeos." },
  { country: "Argentina", name: "TV Pública", url: "https://www.tvpublica.com.ar/", kind: "En vivo y resúmenes", note: "Emisora pública estatal; fútbol en vivo y resúmenes según programación." },
  { country: "Argentina", name: "TV Pública · Liga Profesional", url: "https://www.tvpublica.com.ar/programa/liga-profesional-de-futbol", kind: "En vivo y resúmenes", note: "Programación oficial de TVP para la Liga Profesional." },
  { country: "Argentina", name: "TV Pública · Fútbol permitido", url: "https://www.tvpublica.com.ar/programa/futbol-permitido", kind: "Solo resúmenes", note: "Programa oficial con resúmenes, análisis y contenido de fútbol." },
  { country: "Chile", name: "Chilevisión Deportes", url: "https://www.chilevision.cl/deportes", kind: "En vivo y resúmenes", note: "Canal de señal abierta oficial en Chile; fútbol según derechos." },
  { country: "Chile", name: "MiCHV", url: "https://www.michv.cl/", kind: "En vivo y resúmenes", note: "Plataforma oficial de Chilevisión; streaming gratuito de señal abierta y deportes." },
  { country: "Chile", name: "TVN Deportes", url: "https://www.tvn.cl/deportes", kind: "En vivo y resúmenes", note: "Emisora pública chilena; fútbol nacional y de selección según programación." },
  { country: "Uruguay", name: "Canal 5 · Medios Públicos", url: "https://mediospublicos.uy/category/television/canal-5/", kind: "En vivo y resúmenes", note: "Emisora pública estatal uruguaya; fútbol según programación." },
  { country: "Paraguay", name: "APF", url: "https://www.apf.org.py/", kind: "Solo resúmenes", note: "Sitio oficial de la Asociación Paraguaya de Fútbol." },
  { country: "Paraguay", name: "APF · Vídeos", url: "https://www.apf.org.py/videos", kind: "Solo resúmenes", note: "Vídeos oficiales de la APF; análisis y resúmenes." },
  { country: "Paraguay", name: "APF · Copa Paraguay", url: "https://www.apf.org.py/videos-copa-paraguay", kind: "Solo resúmenes", note: "Vídeos oficiales de Copa Paraguay." },
  { country: "Paraguay", name: "APF TV YouTube", url: "https://www.youtube.com/channel/UCl3ws3H-mW0Ug9cWJEfBn3Q", kind: "Solo resúmenes", note: "Canal oficial APF TV; contenido federativo y resúmenes." },
  { country: "Paraguay", name: "Selección Paraguaya YouTube", url: "https://www.youtube.com/channel/UCbG-IYEesqzV-vxZILoKY2w", kind: "Solo resúmenes", note: "Canal oficial de la selección paraguaya." },
  { country: "Bolivia", name: "Bolivia TV", url: "https://www.boliviatv.bo/", kind: "En vivo y resúmenes", note: "Emisora pública estatal boliviana." },
  { country: "Bolivia", name: "Bolivia TV · Deportes", url: "https://www.boliviatv.bo/principal/deportivo.php", kind: "En vivo y resúmenes", note: "Sección deportiva oficial de Bolivia TV." },
  { country: "Perú", name: "TV Perú · Todo Fútbol", url: "https://www.tvperu.gob.pe/programas/todo-futbol", kind: "Solo resúmenes", note: "Programa oficial de TV Perú; Liga 1 en vivo va por su plataforma de pago." },
  { country: "Perú", name: "TV Perú Deportes", url: "https://www.tvperu.gob.pe/programas/tvperu-deportes", kind: "Solo resúmenes", note: "Noticias y resúmenes de fútbol de la emisora pública peruana." },
  { country: "Colombia", name: "Señal Colombia · Deportes", url: "https://www.senalcolombia.tv/deportes", kind: "En vivo y resúmenes", note: "Emisora pública RTVC; coberturas especiales y resúmenes." },
  { country: "Colombia", name: "Señal Colombia · ABC del Fútbol", url: "https://www.senalcolombia.tv/deportes/abc/futbol", kind: "Solo resúmenes", note: "Programa oficial de RTVC; resúmenes y análisis." },
  { country: "Colombia", name: "Señal Colombia · En vivo", url: "https://www.senalcolombia.tv/senal-en-vivo", kind: "En vivo", note: "Señal pública oficial en directo; incluye fútbol según programación." },
  { country: "Brasil", name: "TV Brasil · Série D", url: "https://tvbrasil.ebc.com.br/brasileiraoseried", kind: "En vivo y resúmenes", note: "Sección oficial de TV Brasil para la Série D." },
  { country: "Brasil", name: "TV Brasil · Femenino", url: "https://tvbrasil.ebc.com.br/brasileirao-feminino", kind: "En vivo y resúmenes", note: "Sección oficial de fútbol femenino brasileño." },
  { country: "Brasil", name: "EBC Play", url: "https://play.ebc.com.br/", kind: "En vivo y resúmenes", note: "Plataforma oficial gratuita de EBC; streaming de TV Brasil y deportes." },
  { country: "Brasil", name: "CBF YouTube", url: "https://www.youtube.com/channel/UCdQuDaRww5NkKpQQ1BJBWww", kind: "Solo resúmenes", note: "Canal oficial de la Confederação Brasileira de Futebol." },
  { country: "México", name: "Canal Once · Mundialista", url: "https://canalonce.mx/programas/el-once-inicial-mundialista", kind: "Solo resúmenes", note: "Emisora pública mexicana; análisis y contenido histórico." },
  { country: "México", name: "Canal Once · Leyendas", url: "https://canalonce.mx/programas/leyendas-del-futbol-mexicano", kind: "Solo resúmenes", note: "Historia y resúmenes de fútbol mexicano." },
  { country: "México", name: "FMF", url: "https://fmf.mx/sobre-la-federacion-mexicana-de-futbol", kind: "Solo resúmenes", note: "Sitio oficial de la Federación Mexicana de Fútbol." },
  { country: "México", name: "Liga MX TV", url: "https://www.youtube.com/LigaMXTV", kind: "Solo resúmenes", note: "Canal oficial de Liga MX; highlights y clips gratuitos." },
  { country: "México", name: "Liga MX TV · Resúmenes", url: "https://www.youtube.com/playlist?list=PLKl0099ohpvHJTmvc9tVJz66f9VbtbcDc", kind: "Solo resúmenes", note: "Playlist oficial de resúmenes y momentos destacados." },
  { country: "México", name: "FMF YouTube", url: "https://www.youtube.com/c/FMFOficial", kind: "Solo resúmenes", note: "Canal oficial de la FMF; resúmenes, historia y selecciones." },
  { country: "Canadá", name: "Canada Soccer (YouTube)", url: "https://www.youtube.com/channel/UCPwOPM0PbkY0S1V_OqA-xjg", kind: "Solo resúmenes", note: "Canal oficial de Canada Soccer; documentales, clips y contenido federativo." },
  { country: "Canadá", name: "CBC · CPL en vivo", url: "https://www.cbc.ca/sports/soccer/cpl/streaming-schedule", kind: "En vivo y resúmenes", note: "Calendario oficial de CBC para la Canadian Premier League." },
  { country: "Estados Unidos", name: "U.S. Soccer (YouTube)", url: "https://www.youtube.com/@ussoccer", kind: "En vivo y resúmenes", note: "Canal oficial de U.S. Soccer; clips y programas en vivo." },
  { country: "Estados Unidos", name: "MLS · Highlights", url: "https://www.mlssoccer.com/video/topics/match-highlights/", kind: "Solo resúmenes", note: "Sección oficial de MLS con goles y resúmenes gratis." },
  { country: "España", name: "RTVE Play · Resúmenes LaLiga", url: "https://www.rtve.es/play/videos/resumenes-de-laliga", kind: "Solo resúmenes", note: "Resúmenes oficiales de LaLiga en el servicio público español." },
  { country: "España", name: "RTVE Play · Deportes", url: "https://www.rtve.es/play/deportes", kind: "En vivo y resúmenes", note: "Liga F y otros eventos en directo según programación." },
  { country: "España", name: "RFEF (YouTube)", url: "https://www.youtube.com/channel/UCQBxzdEPXjy05MtpfbdtMxQ", kind: "En vivo y resúmenes", note: "Canal oficial de la Real Federación Española; sorteos y finales federativas." },
  { country: "Portugal", name: "FPF (YouTube)", url: "https://www.youtube.com/@FPF.Oficial", kind: "Solo resúmenes", note: "Canal oficial de la Federação Portuguesa de Futebol." },
  { country: "Francia", name: "France.tv · Football", url: "https://www.france.tv/sport/football/", kind: "En vivo y resúmenes", note: "Servicio público francés; directos, replays y resúmenes según derechos." },
  { country: "Francia", name: "FFF (YouTube)", url: "https://www.youtube.com/@fff", kind: "Solo resúmenes", note: "Canal oficial de la Fédération Française de Football." },
  { country: "Alemania", name: "ARD · Fußball", url: "https://www.ardmediathek.de/sport/fussball", kind: "En vivo y resúmenes", note: "Highlights de Bundesliga y DFB-Pokal, documentales y algunos directos." },
  { country: "Alemania", name: "DFB (YouTube)", url: "https://www.youtube.com/@DFB", kind: "Solo resúmenes", note: "Canal oficial de la Deutscher Fußball-Bund." },
  { country: "Reino Unido", name: "England Football (YouTube)", url: "https://www.youtube.com/c/EnglandFootball", kind: "Solo resúmenes", note: "Canal oficial de The Football Association." },
  { country: "Reino Unido", name: "Sky Sports · Highlights gratis", url: "https://www.skysports.com/football/news/12572660/download-the-sky-sports-app-free-premier-league-and-f1-highlights-live-sport-streams-scores-news-and-personal-video-feed", kind: "Solo resúmenes", note: "Resúmenes gratuitos en la app oficial; los partidos completos son de pago." },
  { country: "Italia", name: "FIGC (YouTube)", url: "https://www.youtube.com/user/FIGC", kind: "Solo resúmenes", note: "Canal oficial de la Federazione Italiana Giuoco Calcio." },
  { country: "Países Bajos", name: "NOS · Voetbal", url: "https://www.nos.nl/sport/voetbal", kind: "En vivo y resúmenes", note: "Resúmenes y algunos directos de KNVB Beker y selección." },
  { country: "Países Bajos", name: "KNVB (YouTube)", url: "https://www.youtube.com/@knvb", kind: "Solo resúmenes", note: "Canal oficial de la Real Asociación Neerlandesa de Fútbol." },
  { country: "Bélgica", name: "VRT MAX · Sporza", url: "https://www.vrt.be/vrtmax/kanalen/sporza/", kind: "En vivo y resúmenes", note: "Emisora pública flamenca; gratis con perfil, algunos contenidos solo en UE." },
  { country: "Bélgica", name: "VRT MAX · Sporza Voetbal", url: "https://www.vrt.be/vrtmax/a-z/sporza--voetbal", kind: "En vivo y resúmenes", note: "Sección oficial de fútbol de Sporza." },
  { country: "Bélgica", name: "Royal Belgian FA (YouTube)", url: "https://www.youtube.com/@royalbelgianfa", kind: "Solo resúmenes", note: "Canal oficial de la federación belga." },
  { country: "Suiza", name: "RTS · Football", url: "https://www.rts.ch/sport/football", kind: "En vivo y resúmenes", note: "Emisora pública suiza francófona." },
  { country: "Suiza", name: "SRF · Fussball", url: "https://www.srf.ch/sport/fussball", kind: "En vivo y resúmenes", note: "Emisora pública suiza germanófona." },
  { country: "Suiza", name: "SRF · Copa Suiza en vivo", url: "https://www.srf.ch/sport/fussball/schweizer-cup/schweizer-cup-total-bei-srf-alle-spiele-mit-super-league-beteiligung-live", kind: "En vivo", note: "Todos los partidos de la Copa Suiza con equipos de Super League en vivo." },
  { country: "Austria", name: "ORF Sport+", url: "https://tv.orf.at/orfsportplus", kind: "En vivo y resúmenes", note: "Canal público austríaco; fútbol en vivo y resúmenes." },
  { country: "Austria", name: "ORF · Fußball", url: "https://sport.orf.at/fussball/today", kind: "En vivo y resúmenes", note: "Noticias, directos y resúmenes de fútbol austríaco." },
  { country: "Turquía", name: "TRT Spor · Canlı Yayın", url: "https://www.trtspor.com.tr/canli-yayin-izle/trt-spor", kind: "En vivo", note: "Señal en directo gratuita de la emisora pública turca." },
  { country: "Turquía", name: "tabii · TRT Spor", url: "https://tabii.com/tr/watch/live/trtspor?trackId=150022", kind: "En vivo", note: "Plataforma oficial de TRT; registro gratuito, puede haber geobloqueo." },
  { country: "Turquía", name: "TRT Spor · Resúmenes", url: "https://www.trtspor.com.tr/videolar/mac-ozetleri", kind: "Solo resúmenes", note: "Resúmenes y momentos destacados oficiales." },
  { country: "Turquía", name: "TFF", url: "https://www.tff.org/", kind: "Solo resúmenes", note: "Sitio oficial de la Türkiye Futbol Federasyonu." },
  { country: "Turquía", name: "TFF (YouTube)", url: "https://www.youtube.com/channel/UCVoNfzLtczc_TV8-xKjcmKg", kind: "Solo resúmenes", note: "Canal oficial de la federación turca." },
  { country: "Rusia", name: "РФС ТВ", url: "https://www.youtube.com/channel/UCLNgRqvauqKU6SOzdAJSQaw", kind: "En vivo y resúmenes", note: "Canal oficial de la Unión Rusa de Fútbol." },
  { country: "Rusia", name: "RFS", url: "https://rfs.ru/", kind: "Solo resúmenes", note: "Sitio oficial de la Russian Football Union." },
  { country: "Japón", name: "JFA TV · Streams", url: "https://www.youtube.com/@jfa/streams", kind: "En vivo", note: "Pestaña oficial de directos de la Japan Football Association." },
  { country: "Japón", name: "JFA TV · Videos", url: "https://www.youtube.com/@jfa/videos", kind: "En vivo y resúmenes", note: "Partidos completos, highlights y contenido de selecciones." },
  { country: "Japón", name: "J.LEAGUE International", url: "https://www.youtube.com/channel/UCmQp6ZaAejJKKkXc_Y_lh1A", kind: "En vivo y resúmenes", note: "Canal oficial internacional de J.League." },
  { country: "Corea del Sur", name: "KFATV", url: "https://www.youtube.com/@thekfa", kind: "En vivo y resúmenes", note: "Canal oficial de la Korea Football Association." },
  { country: "Corea del Sur", name: "KFATV · Highlights", url: "https://www.youtube.com/playlist?list=PL9a4x_yPK_85xt9aVVDlQMFTeozIMrOV_", kind: "Solo resúmenes", note: "Playlist oficial de momentos destacados." },
  { country: "Corea del Sur", name: "KFA Media", url: "https://media.kfa.or.kr/", kind: "Solo resúmenes", note: "Sitio oficial de medios de la KFA." },
  { country: "India", name: "AIFF · Indian Football", url: "https://www.youtube.com/@IndianFootball", kind: "En vivo y resúmenes", note: "Canal oficial de la All India Football Federation." },
  { country: "India", name: "AIFF · Streams", url: "https://www.youtube.com/@IndianFootball/streams", kind: "En vivo", note: "Transmisiones selectas de fútbol indio." },
  { country: "India", name: "Indian Super League", url: "https://www.youtube.com/@IndianSuperLeague", kind: "En vivo y resúmenes", note: "Todos los partidos 2026-27 gratis en YouTube desde India; puede haber geobloqueo." },
  { country: "Australia", name: "Football Australia (YouTube)", url: "https://www.youtube.com/channel/UC5qRwzD58S_sTEoLpl6AzTQ", kind: "En vivo y resúmenes", note: "Australia Cup y resúmenes oficiales de la federación." },
  { country: "Nueva Zelanda", name: "NZ Football TV", url: "https://www.youtube.com/user/NZFTV/videos", kind: "Solo resúmenes", note: "Canal oficial de New Zealand Football." },
  { country: "Nueva Zelanda", name: "TVNZ Sport (YouTube)", url: "https://www.youtube.com/@TVNZSport", kind: "En vivo y resúmenes", note: "Resúmenes y directos selectos de fútbol." },
  { country: "Sudáfrica", name: "SABC Sport Digital", url: "https://www.youtube.com/@SABCSportDigital", kind: "En vivo y resúmenes", note: "División deportiva oficial de SABC." },
  { country: "Sudáfrica", name: "SABC+", url: "https://sabc-plus.com/", kind: "En vivo y resúmenes", note: "Plataforma oficial de SABC; registro gratuito." },
  { country: "Nigeria", name: "NFF TV", url: "https://www.youtube.com/@nfftv1814", kind: "En vivo y resúmenes", note: "Canal oficial de la Nigeria Football Federation." },
  { country: "Nigeria", name: "NFF", url: "https://www.thenff.com/", kind: "Solo resúmenes", note: "Sitio oficial de la federación nigeriana." },
  { country: "Egipto", name: "EFA TV", url: "https://www.youtube.com/channel/UCHZWuCcKHtp3OLwQOHZC-eg", kind: "Solo resúmenes", note: "Canal oficial de la Egyptian Football Association." },
  { country: "Egipto", name: "EFA", url: "https://www.efa.com.eg/", kind: "Solo resúmenes", note: "Sitio oficial de la federación egipcia." },
  { country: "Marruecos", name: "FRMF", url: "https://www.youtube.com/channel/UCbQlejA3nCVMq-9qw-oZEtQ", kind: "Solo resúmenes", note: "Canal oficial de la Fédération Royale Marocaine de Football." }
];

const normalize = (item, fallbackCountry = 'Global') => ({
  country: item.country || fallbackCountry,
  name: item.name,
  url: item.url,
  kind: item.kind || item.detail || 'En vivo y resúmenes',
  note: item.note || item.detail || '',
  categories: item.categories || ['Fútbol'],
  paid: Boolean(item.paid)
});

const dedupe = (items) => {
  const seen = new Set();
  return items.filter((item) => {
    if (!item?.name || !item?.url) return false;
    const key = item.url.replace(/\/+$/, '').toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const FUTBOL_GRATIS = dedupe([
  ...SOURCES.map((item) => normalize(item)),
  ...TV_SOURCES.map((item) => normalize(item)),
  ...(CATALOG.futbolGratis || []).map((item) => normalize(item))
]);

const FUTBOL_PAGO = dedupe(
  (CATALOG.futbolPago || []).map((item) => normalize({ ...item, paid: true }))
);

const CANALES_MUNDO = dedupe(
  (CATALOG.gratisMundo || []).map((item) => normalize(item))
);

const countriesOf = (data) =>
  [...new Set(data.map((item) => item.country))].sort((a, b) => a.localeCompare(b, 'es'));

const FUTBOL_COUNTRIES = countriesOf(FUTBOL_GRATIS);
const PAGO_COUNTRIES = countriesOf(FUTBOL_PAGO);
const MUNDO_COUNTRIES = countriesOf(CANALES_MUNDO);
const MUNDO_CATEGORIES = [...new Set(CANALES_MUNDO.flatMap((item) => item.categories || []))]
  .sort((a, b) => a.localeCompare(b, 'es'));

const TABS = [
  { id: 'envivo', label: 'TV en vivo', icon: Tv2, data: TV_LIVE },
  { id: 'gratis', label: 'Fútbol gratis', icon: Trophy, data: FUTBOL_GRATIS },
  { id: 'pago', label: 'Fútbol de pago', icon: CreditCard, data: FUTBOL_PAGO },
  { id: 'mundo', label: 'Canales gratis del mundo', icon: Tv2, data: CANALES_MUNDO },
  { id: 'video', label: 'Ver un video público', icon: Play, data: [] }
];

const HERO_COPY = {
  envivo: {
    eyebrow: 'TV MUNDIAL EN VIVO · DENTRO DE HEPH',
    title: 'La tele del mundo, acá mismo.',
    text: 'Elegí un canal y se reproduce dentro de Heph, como una TV. Son señales oficiales y públicas que cada canal transmite por YouTube: no salís a otra página ni gastás ancho de banda de Render.'
  },
  gratis: {
    eyebrow: 'FÚTBOL OFICIAL GRATIS · TODO EL MUNDO',
    title: 'Fútbol gratis, sin páginas piratas.',
    text: 'Emisoras públicas, federaciones y plataformas oficiales que publican partidos, resúmenes y directos sin costo. Se abren en tu navegador; Heph no redistribuye señales.'
  },
  pago: {
    eyebrow: 'FÚTBOL OFICIAL DE PAGO · TODO EL MUNDO',
    title: 'Dónde ver cada liga, con licencia.',
    text: 'Servicios y emisoras oficiales de pago. Heph solo te lleva al sitio con derechos; no incluye formas de evadir el pago.'
  },
  mundo: {
    eyebrow: 'CANALES LEGALES GRATIS · SERIES, PELÍCULAS Y MÁS',
    title: 'Todo el entretenimiento gratis y legal.',
    text: 'Plataformas y canales públicos gratuitos de todo el mundo: series, películas, noticias, documentales, infantiles y deportes. Pueden pedir registro gratuito y tener límites por país.'
  },
  video: {
    eyebrow: 'VIDEOS PÚBLICOS · OPCIONAL',
    title: 'Pegá un video y miralo acá.',
    text: 'Podés reproducir videos públicos de YouTube que permitan incrustación. No hace falta para ver el fútbol o los canales: es una herramienta extra.'
  }
};

const PAGE_SIZE = 30;

export default function Futbol() {
  const [tab, setTab] = useState('envivo');
  const [country, setCountry] = useState('Todos');
  const [category, setCategory] = useState('Todas');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [link, setLink] = useState('');
  const [videoId, setVideoId] = useState('');
  const [error, setError] = useState('');

  const active = TABS.find((item) => item.id === tab) || TABS[0];
  const hero = HERO_COPY[tab] || HERO_COPY.envivo;
  const HeroIcon = tab === 'mundo' ? Globe2 : active.icon;

  const countries =
    tab === 'gratis' ? FUTBOL_COUNTRIES : tab === 'pago' ? PAGO_COUNTRIES : MUNDO_COUNTRIES;

  const filtered = useMemo(() => {
    if (tab === 'video' || tab === 'envivo') return [];
    const q = query.trim().toLocaleLowerCase('es');
    return active.data.filter((item) => {
      if (country !== 'Todos' && item.country !== country) return false;
      if (tab === 'mundo' && category !== 'Todas' && !(item.categories || []).includes(category)) {
        return false;
      }
      if (!q) return true;
      return [item.name, item.country, item.kind, item.note, ...(item.categories || [])]
        .join(' ')
        .toLocaleLowerCase('es')
        .includes(q);
    });
  }, [tab, active, country, category, query]);

  const visible = filtered.slice(0, limit);

  const selectTab = (id) => {
    setTab(id);
    setCountry('Todos');
    setCategory('Todas');
    setQuery('');
    setLimit(PAGE_SIZE);
    setError('');
  };

  const submit = (event) => {
    event.preventDefault();
    const id = youtubeIdFromUrl(link.trim());
    if (!id) {
      setError('Pegá un link de YouTube: youtube.com/watch?v=… o youtu.be/…');
      setVideoId('');
      return;
    }
    setError('');
    setVideoId(id);
  };

  return (
    <div className="page media-page">
      <div className="card news-hero media-hero">
        <div>
          <div className="news-eyebrow">{hero.eyebrow}</div>
          <h1 className="news-title-big">{hero.title}</h1>
          <p className="muted">{hero.text}</p>
        </div>
        <HeroIcon size={26} strokeWidth={1.6} aria-hidden="true" />
      </div>

      <div className="media-tabs" role="tablist" aria-label="Catálogo de TV y fútbol">
        {TABS.map((item) => {
          const Icon = item.icon;
          const count = item.data.length;
          return (
            <button
              type="button"
              key={item.id}
              role="tab"
              aria-selected={tab === item.id}
              className={tab === item.id ? 'active' : ''}
              onClick={() => selectTab(item.id)}
            >
              <Icon size={14} strokeWidth={1.8} aria-hidden="true" /> {item.label}
              {count ? ` · ${count}` : ''}
            </button>
          );
        })}
      </div>

      {tab === 'envivo' ? (
        <LiveTv />
      ) : tab === 'video' ? (
        <div className="card media-player">
          <form className="media-link-form" onSubmit={submit}>
            <label className="media-field media-grow">
              <span>Pegá un video público de YouTube</span>
              <input
                type="url"
                value={link}
                onChange={(event) => setLink(event.target.value)}
                placeholder="https://www.youtube.com/watch?v=…"
                inputMode="url"
              />
            </label>
            <button type="submit" className="primary">
              <Play size={15} fill="currentColor" /> Reproducir
            </button>
          </form>
          {error && <div className="error-box">{error}</div>}
          {videoId && (
            <div className="media-frame-wrap">
              <iframe
                key={videoId}
                title="Video público"
                src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0&playsinline=1`}
                allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          )}
          {!videoId && (
            <p className="muted media-player-hint">
              Si el video es privado o su dueño no permite embeberlo, YouTube lo avisará acá mismo.
            </p>
          )}
        </div>
      ) : (
        <>
          <div className="media-toolbar media-tv-toolbar">
            <label className="media-field media-search">
              <span>Buscar</span>
              <div className="media-search-input">
                <Search size={15} aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setLimit(PAGE_SIZE);
                  }}
                  placeholder="Nombre, país, competencia…"
                />
              </div>
            </label>
            <label className="media-field">
              <span>País</span>
              <select
                value={country}
                onChange={(event) => {
                  setCountry(event.target.value);
                  setLimit(PAGE_SIZE);
                }}
              >
                <option value="Todos">Todos los países</option>
                {countries.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </label>
            {tab === 'mundo' && (
              <label className="media-field">
                <span>Categoría</span>
                <select
                  value={category}
                  onChange={(event) => {
                    setCategory(event.target.value);
                    setLimit(PAGE_SIZE);
                  }}
                >
                  <option value="Todas">Todas</option>
                  {MUNDO_CATEGORIES.map((name) => <option key={name} value={name}>{name}</option>)}
                </select>
              </label>
            )}
            <span className="tiny muted">
              {filtered.length} fuente{filtered.length === 1 ? '' : 's'} oficial{filtered.length === 1 ? '' : 'es'}
            </span>
          </div>

          {filtered.length === 0 ? (
            <div className="card media-empty">No hay fuentes con esos filtros. Probá otro país o búsqueda.</div>
          ) : (
            <div className="media-grid">
              {visible.map((source) => {
                const ItemIcon = source.paid ? CreditCard : tab === 'mundo' ? Tv2 : Trophy;
                return (
                  <article
                    className={`card media-card${source.paid ? ' paid' : ''}`}
                    key={`${source.country}-${source.name}-${source.url}`}
                  >
                    <div className="media-card-icon" aria-hidden="true"><ItemIcon size={18} strokeWidth={1.7} /></div>
                    <div className="media-card-body">
                      <strong>{source.name}</strong>
                      <span className={`media-tag ${source.paid ? 'paid' : 'free'}`}>
                        {source.country}{source.paid ? ' · de pago' : ' · gratis'}
                      </span>
                      {tab === 'mundo' && (source.categories || []).length > 0 && (
                        <div className="media-cats">
                          {source.categories.map((cat) => <span className="media-cat" key={cat}>{cat}</span>)}
                        </div>
                      )}
                      <p>{source.kind} · {source.note}</p>
                      <button type="button" className="link-button" onClick={() => openExternal(source.url)}>
                        Abrir fuente <ExternalLink size={14} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {filtered.length > visible.length && (
            <button
              type="button"
              className="primary media-more"
              onClick={() => setLimit((value) => value + PAGE_SIZE)}
            >
              Ver más ({filtered.length - visible.length} restantes)
            </button>
          )}
        </>
      )}

      <div className="card media-note">
        <strong>Importante:</strong> la disponibilidad depende del país, la competencia y cada plataforma.
        Heph no incluye streams piratas ni formas de evadir el pago.{' '}
        <button type="button" className="link-button" onClick={() => openExternal(CONTACT_URL)}>
          Desarrollo, integraciones o consultas por WhatsApp <ExternalLink size={14} />
        </button>
      </div>
    </div>
  );
}
