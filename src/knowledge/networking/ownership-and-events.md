---
category: networking
sdkVersion: 3.7.0
tags: networking, ownership, sync
---

# Networking en VRChat

## Modelo de Ownership

Cada objeto networked tiene un **owner** (propietario). Solo el owner debe escribir variables sincronizadas.

```csharp
if (Networking.IsOwner(gameObject))
{
    syncedValue = newValue;
    RequestSerialization();
}
```

## Transferencia de Ownership

- **Pickup**: VRChat asigna ownership automáticamente al jugador que recoge el objeto
- **SetOwner**: `Networking.SetOwner(Networking.LocalPlayer, gameObject)`
- **Instance Master**: El primer jugador en la instancia es el master

## Eventos de Red

| Método | Alcance |
|--------|---------|
| `SendCustomEvent("Name")` | Solo local |
| `SendCustomNetworkEvent(All, "Name")` | Todos los jugadores |
| `SendCustomNetworkEvent(Owner, "Name")` | Solo el owner |

## WARNING

Nunca escribas variables `[UdonSynced]` sin verificar `Networking.IsOwner(gameObject)`.
