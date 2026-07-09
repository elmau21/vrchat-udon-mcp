---
category: constraints
sdkVersion: 3.7.0
tags: udonsharp, limitations, csharp
---

# Restricciones de UdonSharp

UdonSharp compila un **subconjunto** de C# a bytecode Udon. No es C# completo.

## APIs No Soportadas

| C# Estándar | Alternativa Udon |
|-------------|------------------|
| `List<T>` | `VRC.SDK3.Data.DataList` |
| `Dictionary<K,V>` | `VRC.SDK3.Data.DataDictionary` |
| `async/await` | `SendCustomEventDelayedSeconds` |
| `Coroutine` / `StartCoroutine` | `SendCustomEventDelayedSeconds` |
| LINQ (`.Where`, `.Select`) | Bucles `for` explícitos |
| `try/catch` | Validación manual |
| `Reflection` | Referencias explícitas |
| `File I/O` | `PlayerData` API |
| `StringBuilder` | Concatenación limitada |
| `DateTime` | `Time.time` o `Networking.GetNetworkDateTime()` |
| `Nullable<T>` | Valores centinela o flags bool |

## Generics

Los generics tienen soporte **muy limitado**. Evita generic classes y métodos genéricos complejos.

## IMPORTANT

Siempre valida tu código con el compilador UdonSharp en Unity antes de publicar.
