import { describe, it, expect } from 'vitest';
import { ValidationService } from '../validators/index.js';

describe('ValidationService', () => {
  const validator = new ValidationService();

  it('detects unsupported List<T>', () => {
    const code = `
using UdonSharp;
public class Test : UdonSharpBehaviour {
    private List<int> items;
}`;
    const result = validator.validate(code);
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.message.includes('List'))).toBe(true);
  });

  it('detects missing UdonSharpBehaviour', () => {
    const code = `public class Test : MonoBehaviour { }`;
    const result = validator.validate(code);
    expect(result.valid).toBe(false);
    expect(result.issues.some((i) => i.message.includes('UdonSharpBehaviour'))).toBe(true);
  });

  it('detects Coroutine usage', () => {
    const code = `
using UdonSharp;
public class Test : UdonSharpBehaviour {
    void Start() { StartCoroutine(MyCoroutine()); }
}`;
    const result = validator.validate(code);
    expect(result.issues.some((i) => i.message.includes('Coroutine'))).toBe(true);
  });

  it('passes valid minimal code', () => {
    const code = `
using UdonSharp;
using UnityEngine;
using VRC.SDKBase;

[UdonBehaviourSyncMode(BehaviourSyncMode.NoVariableSync)]
public class ValidScript : UdonSharpBehaviour
{
    void Start() { }
}`;
    const result = validator.validate(code);
    expect(result.summary.errors).toBe(0);
  });

  it('warns about synced vars without sync mode', () => {
    const code = `
using UdonSharp;
using VRC.SDKBase;
public class Test : UdonSharpBehaviour {
    [UdonSynced] private bool _state;
}`;
    const result = validator.validate(code);
    expect(result.issues.some((i) => i.message.includes('UdonBehaviourSyncMode'))).toBe(true);
  });
});
