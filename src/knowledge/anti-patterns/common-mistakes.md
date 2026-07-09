---
category: anti-patterns
sdkVersion: 3.7.0
tags: anti-patterns, performance, mistakes
---

# Anti-patrones en UdonSharp

## ❌ Escribir Sync en Update()

```csharp
// MAL - sincroniza cada frame
void Update()
{
    syncedPosition = transform.position;
    RequestSerialization();
}
```

**Solución**: Usa `BehaviourSyncMode.Continuous` o sincroniza solo en eventos.

## ❌ SendCustomEvent para Lógica de Red

```csharp
// MAL - solo se ejecuta localmente
SendCustomEvent("OnGameStart");
```

**Solución**: `SendCustomNetworkEvent(NetworkEventTarget.All, "OnGameStart")`

## ❌ GetComponent en Update()

```csharp
// MAL - búsqueda costosa cada frame
void Update()
{
    var rb = GetComponent<Rigidbody>();
}
```

**Solución**: Cachea en `Start()` o usa `[SerializeField]`.

## ❌ Strings como Estado Synced

```csharp
// MAL - alto consumo de ancho de banda
[UdonSynced] private string playerName;
```

**Solución**: Sincroniza `int playerId` y resuelve el nombre localmente.

## ❌ Confiar en el Cliente

```csharp
// MAL - cualquier jugador puede activar esto
public override void Interact()
{
    score += 100; // Sin verificación de ownership
}
```

**Solución**: Verifica ownership y autoridad antes de modificar estado.

## ❌ Demasiadas Variables Synced

Más de 10-15 variables synced por behaviour indica que necesitas refactorizar.
