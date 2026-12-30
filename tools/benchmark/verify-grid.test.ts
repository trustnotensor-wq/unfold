import {expect, test} from 'bun:test'
import {mkdtemp, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {gridDigest, type GridDigest} from '@/tools/benchmark/verify-grid'

test('reject concealed worksheet data even when all sampled facts remain visible', async () => {
  const table = '<table><tbody><tr><th>1</th><td>First</td><td>Unsampled</td><td>Last</td></tr></tbody></table>'
  const source = '<div style="display:none">' + table.replace('<table>', '<table class="waffle grid-minimized">') + '</div>'
  expect(await gridDigest(new Response(source), true)).toEqual(await gridDigest(new Response(table), false))
  for (const html of [
    table.replace('<td>Unsampled', '<td hidden>Unsampled'),
    table.replace('Unsampled', '<span aria-hidden="true">Unsampled</span>'),
    table.replace('Unsampled', '<span style="opacity:0">Unsampled</span>'),
    table.replace('Unsampled', '<template>Unsampled</template>'),
    table.replace('Unsampled', '<canvas>Unsampled</canvas>'),
    '<div inert>' + table + '</div>',
    '<details>' + table + '</details>',
    '<style>td {display:none}</style>' + table,
  ]) await expect(gridDigest(new Response(html), false)).rejects.toThrow('Concealed worksheet output')
})

test('grid verification compares every visible row, including blank cells and spans, without printing contents', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'unfold-grid-'))
  const publisher = join(directory, 'publisher.html')
  const unfold = join(directory, 'unfold.html')
  const first = '<tr><th>1</th><td rowspan="2">Private &amp; <b>one</b></td><td></td><td colspan="2">A<br>B</td></tr>'
  const second = '<tr><th>3</th><td>λ</td><td></td><td>Last</td></tr>'
  const hidden = '<tr style="display: none"><th>2</th><td>Hidden</td></tr>'
  const chunk = '<table class="waffle grid-minimized"><thead><tr><th>A</th></tr></thead><tbody>'
  const end = '</tbody></table>'
  const checkFiles = async (rows: string, code: number) => {
    await Bun.write(unfold, '<table>' + rows + '</table>')
    const run = Bun.spawnSync([process.execPath, join(import.meta.dir, 'verify-grid.ts'), publisher, unfold], {timeout: 3000})
    expect(run.exitCode).toBe(code)
    const output = run.stdout.toString()
    expect(output + run.stderr.toString()).not.toMatch(/Private|Hidden|Last/)
    if (!code) expect(JSON.parse(output)).toEqual({rows: 2, cells: 6, blanks: 2, sha256: expect.stringMatching(/^[a-f0-9]{64}$/)})
  }
  try {
    await checkFiles(first, 2) // The publisher file has not been created yet.
    const active = first.replace('</b>', '</b><script>alert(1)</script><style>b{color:red}</style>')
    await Bun.write(publisher, chunk + active + hidden + end + chunk + second + end)
    const rows = first.replace('&amp; <b>one</b>', '&#38;   one').replace('<br>', ' ') + second
    await checkFiles(rows, 0)
    await checkFiles(second + first, 1)
    await checkFiles(rows.replace('Last', 'Changed'), 1)
    await checkFiles(rows.replace('<td></td>', ''), 1)
    await checkFiles(rows.replace('rowspan="2"', ''), 1)
    await checkFiles(rows.replace('colspan="2"', ''), 1)
    await checkFiles(rows.replace('<th>3', '<th>4'), 1)
    await checkFiles('', 2)

    // A Google frozen pane has an empty separator row plus a vertical divider in each data row.
    const divider = '<td class="freezebar-cell"></td>'
    const separator = '<tr><th class="freezebar-cell freezebar-horizontal-handle"></th>' + divider.repeat(4) + '</tr>'
    const literal = '&quot;&lt;br&gt;&quot; &amp;lt;br&amp;gt;'
    const frozen = first.replace('</th>', '</th>' + divider).replace('<td></td>', '<td class="freezebar-cell" id="real"></td>')
    const last = second.replace('</th>', '</th>' + divider).replace('Last', literal)
    await Bun.write(publisher, chunk + frozen + separator + last + end)
    const plain = rows.replace('Last', literal.replaceAll('&quot;', '"'))
    await checkFiles(plain, 0)
    const digest: GridDigest = await gridDigest(new Response(Bun.file(publisher)), true)
    expect(await gridDigest(new Response('<table>' + plain + '</table>'), false)).toEqual(digest)
    const stream = new ReadableStream<Uint8Array>({start(controller) {
      for (const part of ['<table>', ...plain.split(/(?=amp;)/), '</table>'])
        controller.enqueue(new TextEncoder().encode(part))
      controller.close()
    }})
    expect(await gridDigest(new Response(stream), false)).toEqual(digest)
    await checkFiles(plain.replace('<td></td>', ''), 1)
    await checkFiles(plain.replace('&lt;br&gt;', '<br>'), 1)
  } finally {
    await rm(directory, {recursive: true})
  }
})
