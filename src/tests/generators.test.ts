import { describe, it, expect } from 'vitest';
import { ScriptGeneratorService } from '../services/generator-service.js';
import { TemplateRepository } from '../repositories/index.js';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const templatePath = resolve(__dirname, '../templates');

describe('ScriptGeneratorService', () => {
  const repo = new TemplateRepository([templatePath]);
  const generator = new ScriptGeneratorService(repo);

  it('generates door script from template', () => {
    const code = generator.generate('door', 'MyDoor');
    expect(code).toContain('class MyDoor');
    expect(code).toContain('UdonSharpBehaviour');
    expect(code).toContain('UdonSynced');
  });

  it('generates pickup script', () => {
    const code = generator.generate('pickup', 'MyPickup');
    expect(code).toContain('class MyPickup');
    expect(code).toContain('OnPickup');
  });

  it('generates fallback for custom type', () => {
    const code = generator.generate('custom', 'CustomScript', 'Do something special');
    expect(code).toContain('class CustomScript');
    expect(code).toContain('Do something special');
  });

  it('includes requirements in output', () => {
    const code = generator.generate('elevator', 'MyElevator', 'Support 5 floors');
    expect(code).toContain('Support 5 floors');
  });
});
