import { test, expect } from 'bun:test'
import { Failure } from '@/src/contracts'

test('operational failures expose stable reasons without upstream details', () => {
  const error = new Failure('unsupported')
  expect(error).toBeInstanceOf(Error)
  expect(error.reason).toBe('unsupported')
})
