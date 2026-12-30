import { expect, test } from 'bun:test'
import { visibleDocument } from '@/tools/evidence/visible'

test('T-001 · count declarative shadow content, excluding normal templates and hidden fallback', () => {
  const html = `<html><body><app-view><template shadowrootmode="open">
    <card-view><template shadowrootmode="open">
      <h1>Sample record</h1><p>Visible summary</p><template>Hidden fallback</template>
      <p hidden>Stale record</p><style>.app {display:block}</style>
    </template></card-view>
    <template shadowrootmode="unsupported">Inert</template>
  </template></app-view></body></html>`
  expect(visibleDocument(html).text).toBe('Sample record Visible summary')
})
test('denial in a serialized root must not qualify', () => {
  const page = visibleDocument('<app-view><template shadowrootmode="open"><h1>Access denied</h1></template></app-view>')
  expect(page.denied).toBe(true)
})
