#!/usr/bin/env python3
"""Prototipo: decodifica el fondo EGA de una sala de Maniac Mansion V2 y lo
escribe como PNG. Sirve para validar el formato antes de portarlo a Rust.

Uso: python3 tools/proto_room.py <sala> [salida.png]
"""
import struct
import sys
import zlib


def decode_lfl(path):
    raw = open(path, "rb").read()
    return bytes(b ^ 0xFF for b in raw)


def resources(data):
    out = []
    pos = 0
    while pos < len(data):
        ln = struct.unpack_from("<H", data, pos)[0]
        start = pos
        pos += 2
        if ln == 0xFFFF:
            continue
        out.append((start, data[start:start + ln]))   # incluye la palabra de longitud
        pos += ln - 2
    return out


def room_header(blk):
    return {
        "len": struct.unpack_from("<H", blk, 0)[0],
        "width": struct.unpack_from("<H", blk, 4)[0],
        "height": struct.unpack_from("<H", blk, 6)[0],
        "im00": struct.unpack_from("<H", blk, 0x0A)[0],
        "num_objects": blk[20],
        "box_offs": blk[0x15],
        "num_sounds": blk[22],
        "num_scripts": blk[23],
        "excd": struct.unpack_from("<H", blk, 0x18)[0],
        "encd": struct.unpack_from("<H", blk, 0x1A)[0],
    }


def decode_background(blk, width, height, im00):
    """Reconstruye la imagen completa (GdiV2::prepareDrawBitmap).

    El barrido es por columnas: para cada x de 0..width, para cada y de
    0..height. Cada "tira" del flujo codifica una columna de 'height' pixeles
    como repeticiones de un color:

      * bit 7 a cero -> run = nibble alto, color = nibble bajo (tira solida)
      * bit 7 a uno  -> run = bits 0-6; la columna NO se reescribe, se repite
                         el pixel de la columna anterior en cada fila
                         (mecanismo de "dither" de ScummVM)

    Si run queda a cero se lee un byte extra con la longitud.
    """
    src = im00
    img = bytearray(width * height)
    dither_table = bytearray(height)     # color por fila, persistente entre columnas
    run = 1
    color = 0
    dither = False
    for x in range(width):
        base = x * height
        for y in range(height):
            run = (run - 1) & 0xFF
            if run == 0:
                data = blk[src]
                src += 1
                if data & 0x80:
                    run = data & 0x7F
                    dither = True
                else:
                    run = data >> 4
                    dither = False
                color = data & 0x0F
                if run == 0:
                    run = blk[src]
                    src += 1
            if not dither:
                dither_table[y] = color
            img[base + y] = dither_table[y]
    return img, src


EGA = [
    (0x00, 0x00, 0x00), (0x00, 0x00, 0xAA), (0x00, 0xAA, 0x00), (0x00, 0xAA, 0xAA),
    (0xAA, 0x00, 0x00), (0xAA, 0x00, 0xAA), (0xAA, 0x55, 0x00), (0xAA, 0xAA, 0xAA),
    (0x55, 0x55, 0x55), (0x55, 0x55, 0xFF), (0x55, 0xFF, 0x55), (0x55, 0xFF, 0xFF),
    (0xFF, 0x55, 0x55), (0xFF, 0x55, 0xFF), (0xFF, 0xFF, 0x55), (0xFF, 0xFF, 0xFF),
]


def write_png(path, width, height, rows_rgb):
    def chunk(tag, data):
        return (struct.pack(">I", len(data)) + tag + data +
                struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF))

    raw = b"".join(b"\x00" + bytes(r) for r in rows_rgb)
    png = (b"\x89PNG\r\n\x1a\n" +
           chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)) +
           chunk(b"IDAT", zlib.compress(raw, 9)) +
           chunk(b"IEND", b""))
    open(path, "wb").write(png)


def main():
    room = int(sys.argv[1])
    out = sys.argv[2] if len(sys.argv) > 2 else "sala%02d.png" % room
    data = decode_lfl("gamedata/%02d.LFL" % room)
    blk = resources(data)[0][1]
    h = room_header(blk)
    print("cabecera:", h)
    img, consumed = decode_background(blk, h["width"], h["height"], h["im00"])
    print("imagen %dx%d, bytes consumidos desde im00=%d -> %d (recurso %d bytes)"
          % (h["width"], h["height"], h["im00"], consumed, len(blk)))

    rows = []
    for y in range(h["height"]):
        row = bytearray()
        for x in range(h["width"]):
            c = img[x * h["height"] + y] & 0x0F
            row += bytes(EGA[c])
        rows.append(row)
    write_png(out, h["width"], h["height"], rows)
    print("escrito", out)


if __name__ == "__main__":
    main()
