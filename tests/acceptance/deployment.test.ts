import {test,expect} from 'bun:test'
import {options} from '@/src/server'
test('T-014/015 production image admits only runtime source, uses non-root and checks health',async()=>{
 const file=await Bun.file('deployment/Dockerfile').text()
 const allowed=(await Bun.file('.dockerignore').text()).trim().split('\n')
 expect(allowed[0]).toBe('**')
 expect(allowed.filter(line=>line.startsWith('!'))).toEqual(['!package.json','!bun.lock','!tsconfig.json','!src/','!src/**'])
 expect(allowed).toContain('**/*.test.ts')
 expect(file).toContain('USER bun')
 expect(file).toContain('HEALTHCHECK')
 expect(file).not.toContain('STRING_API_KEY')
 const res=await options.fetch(new Request('http://127.0.0.1/health'))
 expect(await res.json()).toHaveProperty('status','ok')
})
