---
category: patterns
sdkVersion: 3.7.0
tags: patterns, best-practices
---

# Patrones Comunes en UdonSharp

## Object Pooling

Reutiliza objetos en lugar de instanciar/destruir:

```csharp
public GameObject[] pool;
private int _nextIndex;

public GameObject GetFromPool()
{
    GameObject obj = pool[_nextIndex];
    _nextIndex = (_nextIndex + 1) % pool.Length;
    obj.SetActive(true);
    return obj;
}
```

## State Machine Manual

Usa un int para el estado en lugar de enums complejos:

```csharp
[UdonSynced] private int _state; // 0=idle, 1=active, 2=complete

public void AdvanceState()
{
    if (!Networking.IsOwner(gameObject)) return;
    _state++;
    RequestSerialization();
}
```

## Persistencia con PlayerData

```csharp
public override void OnPlayerRestored(VRCPlayerApi player)
{
    if (player.isLocal)
    {
        int score = PlayerData.GetInt(player, "score");
        // Restaurar estado del jugador
    }
}
```

## Cache de Referencias

Siempre cachea en `Start()`, nunca en `Update()`:

```csharp
private Transform _cachedTransform;

void Start()
{
    _cachedTransform = transform;
}
```
