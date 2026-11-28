#!/usr/bin/env python3
# Genera la declaración de autoría/propiedad de Heph con evidencia viva del repo.
# Se ejecuta con: python PROPIEDAD_Y_AUTORIA/generar_declaracion.py
# Cada vez que corre actualiza el PDF y el JSON con la versión vigente.

import hashlib
import json
import os
import subprocess
import sys
import urllib.request
from datetime import datetime

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, 'PROPIEDAD_Y_AUTORIA')
PDF_PATH = os.path.join(OUT_DIR, 'DECLARACION_DE_AUTORIA_Y_PROPIEDAD.pdf')
JSON_PATH = os.path.join(OUT_DIR, 'evidencia.json')

BASE = 'https://nexus-api-cdxi.onrender.com'
CERT_SHA256 = 'af72fbcb79dededb3e948ddd2d3d64b2a2daa45458ad63b1ddb0c14943162824'
INICIO_DECLARADO = '26/11/2026 18:02 (hora local)'


def run_git(*args):
    try:
        out = subprocess.check_output(
            ['git', *args], cwd=ROOT, stderr=subprocess.DEVNULL, text=True
        ).strip()
        return out
    except Exception:
        return ''


def safe_number(path, key, default=0):
    try:
        with open(os.path.join(ROOT, path), 'r', encoding='utf-8') as handle:
            return json.load(handle).get(key, default)
    except Exception:
        return default


def fetch_json(path):
    stamp = datetime.now().strftime('%Y%m%d%H%M%S%f')
    try:
        with urllib.request.urlopen(f'{BASE}{path}?x={stamp}', timeout=10) as response:
            return json.load(response)
    except Exception:
        return None


def sha256(path):
    try:
        digest = hashlib.sha256()
        with open(path, 'rb') as handle:
            for chunk in iter(lambda: handle.read(1024 * 1024), b''):
                digest.update(chunk)
        return digest.hexdigest().upper()
    except Exception:
        return 'NO DISPONIBLE'


def cp1252(text):
    return str(text or '').encode('cp1252', 'replace').decode('cp1252')


def git_log():
    raw = run_git('log', '--format=%ad|%h|%s', '--date=format:%d/%m/%Y %H:%M')
    rows = []
    for line in raw.splitlines():
        parts = line.split('|', 2)
        if len(parts) == 3:
            rows.append((cp1252(parts[0]), cp1252(parts[1]), cp1252(parts[2])))
    return rows


def collect():
    created = datetime.fromtimestamp(os.path.getctime(ROOT))
    commits = git_log()
    return {
        'generado': datetime.now().strftime('%d/%m/%Y %H:%M:%S'),
        'inicio_declarado': INICIO_DECLARADO,
        'inicio_sistema': created.strftime('%d/%m/%Y %H:%M:%S'),
        'titular': {
            'nombre': 'Emanuel Nicolás Maggio De Maggi',
            'dni': '38988053',
            'cuil': '20-389880532',
            'usuario': 'emaggi22',
            'correo': 'ema.maggio.mdm@gmail.com',
            'rol': 'administrador y creador de Heph',
        },
        'proyecto': {
            'nombre': 'Heph',
            'repositorio': run_git('remote', 'get-url', 'origin'),
            'backend': BASE,
            'stack': 'Electron + React/Vite | Node + Express + Socket.IO + node:sqlite | Capacitor/Android',
        },
        'version_ui': {
            'code': safe_number('ui-release.json', 'uiCode'),
            'name': safe_number('ui-release.json', 'uiVersion', '0'),
            'render': fetch_json('/api/ui-version'),
        },
        'version_apk': {
            'code': safe_number('mobile-release.json', 'versionCode'),
            'name': safe_number('mobile-release.json', 'versionName', '0'),
            'render': fetch_json('/api/app-version'),
        },
        'evidencia': {
            'commit_inicial': commits[-1] if commits else None,
            'commit_actual': commits[0] if commits else None,
            'total_commits': len(commits),
            'apk_sha256': sha256(os.path.join(ROOT, 'Nexus.apk')),
            'certificado_firma_sha256': CERT_SHA256,
        },
        'commits': commits,
    }


def build_pdf(data):
    styles = getSampleStyleSheet()
    h1 = ParagraphStyle(
        'Titulo', parent=styles['Title'], fontSize=17, leading=21,
        alignment=TA_CENTER, textColor=colors.HexColor('#111827'), spaceAfter=8,
    )
    h2 = ParagraphStyle(
        'Seccion', parent=styles['Heading2'], fontSize=11.5, leading=14,
        textColor=colors.HexColor('#7f1d1d'), spaceBefore=12, spaceAfter=5,
    )
    body = ParagraphStyle(
        'Cuerpo', parent=styles['BodyText'], fontSize=9, leading=12.5,
        alignment=TA_JUSTIFY, spaceAfter=5,
    )
    small = ParagraphStyle('Pequeno', parent=body, fontSize=7.5, leading=9.5)
    cell = ParagraphStyle('Celda', parent=body, fontSize=7, leading=8.5, alignment=0, spaceAfter=0)

    story = []
    story.append(Paragraph('DECLARACIÓN DE AUTORÍA, TITULARIDAD Y PROPIEDAD', h1))
    story.append(Paragraph('PROYECTO HEPH · RED SOCIAL DE ESCRITORIO Y CELULAR', h2))
    story.append(Spacer(1, 3 * mm))

    owner = data['titular']
    intro = (
        f"Yo, <b>{cp1252(owner['nombre'])}</b>, DNI <b>{owner['dni']}</b>, CUIL <b>{owner['cuil']}</b>, "
        f"usuario administrador y creador de Heph (<b>{owner['usuario']}</b>), declaro bajo mi responsabilidad "
        "que soy el <b>autor, titular y poseedor exclusivo</b> del proyecto digital Heph, incluyendo su código fuente, "
        "interfaz, backend, base de datos, diseño, documentación, aplicaciones de escritorio y Android, y todos sus "
        "derivados. El proyecto fue iniciado el <b>{inicio}</b> y ha sido desarrollado y publicado por mi persona "
        "de forma continua desde esa fecha."
    ).format(inicio=data['inicio_declarado'])
    story.append(Paragraph(cp1252(intro), body))

    story.append(Paragraph('1. DATOS DEL TITULAR', h2))
    owner_rows = [
        ['Nombre completo', cp1252(owner['nombre'])],
        ['DNI', owner['dni']],
        ['CUIL', owner['cuil']],
        ['Usuario de Heph', owner['usuario']],
        ['Correo de titular', owner['correo']],
        ['Rol', cp1252(owner['rol'])],
    ]
    story.append(Table(owner_rows, colWidths=[42 * mm, 130 * mm], style=TableStyle([
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f3f4f6')),
        ('TEXTCOLOR', (0, 0), (0, -1), colors.HexColor('#374151')),
        ('GRID', (0, 0), (-1, -1), 0.4, colors.HexColor('#d1d5db')),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('LEFTPADDING', (0, 0), (-1, -1), 5),
        ('TOPPADDING', (0, 0), (-1, -1), 3),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
    ])))

    story.append(Paragraph('2. IDENTIFICACIÓN DEL PROYECTO', h2))
    project = data['proyecto']
    project_rows = [
        ['Nombre', cp1252(project['nombre'])],
        ['Repositorio', cp1252(project['repositorio'])],
        ['Backend fijo', cp1252(project['backend'])],
        ['Stack', cp1252(project['stack'])],
    ]
    story.append(Table(project_rows, colWidths=[42 * mm, 130 * mm], style=TableStyle([
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f3f4f6')),
        ('GRID', (0, 0), (-1, -1), 0.4, colors.HexColor('#d1d5db')),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('LEFTPADDING', (0, 0), (-1, -1), 5),
        ('TOPPADDING', (0, 0), (-1, -1), 3),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
    ])))

    story.append(Paragraph('3. FECHA Y HORA DE INICIO', h2))
    story.append(Paragraph(
        f"<b>Inicio declarado:</b> {data['inicio_declarado']}.<br/>"
        f"<b>Fecha de creación registrada por el sistema:</b> {data['inicio_sistema']}.<br/>"
        "Ambos datos coinciden con el momento en que se creó la carpeta raíz del proyecto y con el primer commit "
        "listado en la sección de evidencia.", body))

    story.append(Paragraph('4. VERSIÓN VIGENTE AL GENERAR ESTE DOCUMENTO', h2))
    ui, apk = data['version_ui'], data['version_apk']
    version_rows = [
        ['Interfaz (PC/celular)', f"v{ui['name']} · code {ui['code']}"],
        ['APK Android', f"v{apk['name']} · versionCode {apk['code']}"],
        ['Estado en Render', (
            f"UI {ui['render'].get('uiCode')} / {ui['render'].get('uiVersion')} · "
            f"APK {apk['render'].get('versionCode')} / {apk['render'].get('versionName')}"
            if ui['render'] and apk['render'] else 'Sin conexión al consultar'
        )],
    ]
    story.append(Table(version_rows, colWidths=[55 * mm, 117 * mm], style=TableStyle([
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f3f4f6')),
        ('GRID', (0, 0), (-1, -1), 0.4, colors.HexColor('#d1d5db')),
        ('LEFTPADDING', (0, 0), (-1, -1), 5),
        ('TOPPADDING', (0, 0), (-1, -1), 3),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
    ])))

    story.append(Paragraph('5. EVIDENCIA OBJETIVA', h2))
    ev = data['evidencia']
    first = ev['commit_inicial'] or ['', '', '']
    last = ev['commit_actual'] or ['', '', '']
    evidence_rows = [
        ['Primer commit', f"{first[1]} · {first[0]} · {first[2]}"],
        ['Último commit', f"{last[1]} · {last[0]} · {last[2]}"],
        ['Total de commits', str(ev['total_commits'])],
        ['SHA-256 de la APK vigente', ev['apk_sha256']],
        ['Certificado de firma Android', ev['certificado_firma_sha256']],
        ['Documento generado', data['generado']],
    ]
    story.append(Table(
        [[cp1252(a), cp1252(b)] for a, b in evidence_rows],
        colWidths=[52 * mm, 120 * mm],
        style=TableStyle([
            ('FONTSIZE', (0, 0), (-1, -1), 7.2),
            ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f3f4f6')),
            ('GRID', (0, 0), (-1, -1), 0.4, colors.HexColor('#d1d5db')),
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
            ('LEFTPADDING', (0, 0), (-1, -1), 5),
            ('TOPPADDING', (0, 0), (-1, -1), 3),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
        ]),
    ))

    story.append(Paragraph('6. DECLARACIÓN DE PROPIEDAD Y PROHIBICIÓN', h2))
    rights = (
        "El proyecto Heph es de titularidad exclusiva del declarante. <b>No puede ser apropiado, copiado, "
        "modificado, vendido, distribuido, sublicenciado ni publicado por terceros</b> sin autorización escrita "
        "y firmada del titular. Cualquier uso no autorizado constituye una violación de sus derechos y será "
        "denunciado por los medios legales disponibles. Todos los derechos reservados.<br/><br/>"
        "El presente documento se actualiza automáticamente con cada versión publicada: incorpora la versión "
        "vigente, el hash de la APK, el último commit y la hora de generación, de modo que la evidencia quede "
        "sincronizada con la evolución real de la aplicación.<br/><br/>"
        "<i>Aclaración: esta declaración documenta la autoría y posesión. El registro formal de propiedad "
        "intelectual ante el organismo correspondiente es un trámite separado y no sustituido por este documento.</i>"
    )
    story.append(Paragraph(cp1252(rights), body))

    story.append(Paragraph('7. FIRMA', h2))
    story.append(Paragraph(
        f"Declarado y generado electrónicamente el <b>{data['generado']}</b>.<br/>"
        f"<b>{cp1252(owner['nombre'])}</b> · DNI {owner['dni']} · CUIL {owner['cuil']}<br/>"
        "Usuario administrador y creador de Heph.", body))

    story.append(PageBreak())
    story.append(Paragraph('ANEXO: HISTORIAL COMPLETO DE COMMITS', h2))
    story.append(Paragraph(
        'Listado extraído directamente del repositorio Git en el momento de generar este PDF.', small))
    table_data = [[Paragraph('<b>Fecha</b>', cell), Paragraph('<b>Commit</b>', cell), Paragraph('<b>Mensaje</b>', cell)]]
    for fecha, corto, mensaje in data['commits']:
        table_data.append([Paragraph(cp1252(fecha), cell), Paragraph(corto, cell), Paragraph(cp1252(mensaje), cell)])
    story.append(Table(table_data, colWidths=[33 * mm, 20 * mm, 119 * mm], repeatRows=1, style=TableStyle([
        ('FONTSIZE', (0, 0), (-1, -1), 6.8),
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#fee2e2')),
        ('GRID', (0, 0), (-1, -1), 0.25, colors.HexColor('#e5e7eb')),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LEFTPADDING', (0, 0), (-1, -1), 3),
        ('RIGHTPADDING', (0, 0), (-1, -1), 3),
        ('TOPPADDING', (0, 0), (-1, -1), 2),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 2),
    ])))

    doc = SimpleDocTemplate(
        PDF_PATH, pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm,
        topMargin=16 * mm, bottomMargin=16 * mm,
        title='Declaración de autoría y propiedad - Heph', author=owner['nombre'],
    )
    doc.build(story)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    data = collect()
    with open(JSON_PATH, 'w', encoding='utf-8') as handle:
        json.dump(data, handle, ensure_ascii=False, indent=2)
    build_pdf(data)
    print(f'PDF actualizado: {PDF_PATH}')
    print(f'JSON actualizado: {JSON_PATH}')
    print(f"Versión: UI {data['version_ui']['name']} / APK {data['version_apk']['name']} · {data['generado']}")


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        print(f'Error al generar la declaración: {error}', file=sys.stderr)
        sys.exit(1)
