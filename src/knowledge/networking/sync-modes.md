---
category: networking
sdkVersion: 3.7.0
tags: sync, bandwidth, optimization
---

# Modos de Sincronización

## BehaviourSyncMode

| Modo | Uso | Ancho de Banda |
|------|-----|----------------|
| `NoVariableSync` | Sin variables sync | Ninguno |
| `Continuous` | Objetos físicos en movimiento | Alto (~12-20 bytes/frame) |
| `Manual` | Control explícito con `RequestSerialization()` | Bajo (por evento) |
| `OnChange` | Solo cuando el valor cambia | Muy bajo |

## Cuándo Usar Cada Modo

### Continuous
- Objetos con Rigidbody que se mueven constantemente
- Pickups siendo arrastrados
- **NO** usar para estado de juego o UI

### Manual (Recomendado por defecto)
- Estado de puertas, puzzles, inventario
- Llamar `RequestSerialization()` solo cuando el valor cambia

### OnChange
- Variables bool (puerta abierta/cerrada)
- Contadores que cambian infrecuentemente

## FieldChangeCallback

```csharp
[UdonSynced, FieldChangeCallback(nameof(OnDoorChanged))]
private bool _isOpen;

private void OnDoorChanged()
{
    UpdateDoorVisual();
}
```

## CAVEAT

Cada variable synced adicional aumenta el costo de cada serialización.
