#!/usr/bin/env python3
"""Sondea el layout de guiones, objetos y cajas en los .LFL ya decodificados.

Uso: python3 tools/probe_layout.py
"""
import os
import struct

DEC = '/home/ibetanzos/Projects/maniac/decomp/lfl/decoded'


def u16(d, at):
    return struct.unpack_from("<H", d, at)[0]


def load_index():
    d = open(os.path.join(DEC, "00.LFL"), "rb").read()
    magic = u16(d, 0)
    ngo = u16(d, 2)
    p = 4 + ngo
    tables = []
    for kind in range(4):
        n = d[p]
        p += 1
        files = list(range(n)) if kind == 0 else list(d[p:p + n])
        p += n
        offs = list(struct.unpack_from("<%dH" % n, d, p))
        p += 2 * n
        tables.append(list(zip(files, offs)))
    return magic, ngo, tables, p, len(d)


def block(filenum, off):
    d = open(os.path.join(DEC, "%02d.LFL" % filenum), "rb").read()
    ln = u16(d, off)
    return d[off:off + ln]


def hexs(b, n=32):
    return " ".join("%02x" % x for x in b[:n])


def main():
    magic, ngo, tables, p, size = load_index()
    print("magic=%04x numGlobalObjects=%d index_end=%d size=%d" % (magic, ngo, p, size))
    for name, t in zip(["rooms", "costumes", "scripts", "sounds"], tables):
        print("  %-9s n=%d" % (name, len(t)))

    scripts = tables[2]
    print("\n== guiones globales: primeros bytes == ")
    for sid in (1, 2, 4, 5, 9, 12, 20):
        if sid - 1 >= len(scripts):
            continue
        f, off = scripts[sid - 1]
        if off == 0xFFFF or f == 0:
            print("script %-3d no disponible (file=%d off=%04x)" % (sid, f, off))
            continue
        b = block(f, off)
        print("script %-3d file=%02d off=%04x len=%d" % (sid, f, off, len(b)))
        print("   @0 : " + hexs(b, 24))
        print("   @2 : " + hexs(b[2:], 24))
        print("   @6 : " + hexs(b[6:], 24))

    rooms = tables[0]
    for rn in (1, 7):
        f, off = rooms[rn]
        b = block(f, off)
        num_objects = b[20]
        box_offs = b[0x15]
        num_sounds = b[22]
        num_scripts = b[23]
        excd = u16(b, 0x18)
        encd = u16(b, 0x1A)
        im00 = u16(b, 0x0A)
        print("\n== sala %d == " % rn)
        print("len=%d w=%d h=%d im00=%04x obj=%d box_offs=%02x snd=%d scr=%d excd=%04x encd=%04x"
              % (len(b), u16(b, 4), u16(b, 6), im00, num_objects, box_offs,
                 num_sounds, num_scripts, excd, encd))
        base = 28
        obim = [u16(b, base + 2 * i) for i in range(num_objects)]
        obcd = [u16(b, base + 2 * num_objects + 2 * i) for i in range(num_objects)]
        for i in range(min(num_objects, 6)):
            c = b[obcd[i]:obcd[i] + 24]
            print("  obj%-3d obim=%04x obcd=%04x id=%d x=%d y=%d w=%d h=%d walk=(%d,%d) parent=%d pstate=%d dir=%d"
                  % (i, obim[i], obcd[i], u16(c, 6), c[9] * 8, (c[10] & 0x7F) * 8,
                     c[11] * 8, c[15] & 0xF8, c[13] * 8, (c[14] & 0x1F) * 8,
                     c[12], 8 if c[10] & 0x80 else 0, c[15] & 7))
            print("       obcd: " + hexs(c, 20))
        tail = base + 4 * num_objects
        print("  tras la tabla de objetos (@%04x): %s" % (tail, hexs(b[tail:], 48)))
        print("  cajas (@%02x): %s" % (box_offs, hexs(b[box_offs:], 48)))
        print("  encd (@%04x): %s" % (encd, hexs(b[encd:], 24)))
        print("  excd (@%04x): %s" % (excd, hexs(b[excd:], 24)))


if __name__ == "__main__":
    main()
