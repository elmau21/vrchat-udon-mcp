---
category: examples
sdkVersion: 3.7.0
tags: example, door, interaction
---

# Ejemplo: Puerta Interactiva

```csharp
using UdonSharp;
using UnityEngine;
using VRC.SDKBase;

[UdonBehaviourSyncMode(BehaviourSyncMode.Manual)]
public class DoorExample : UdonSharpBehaviour
{
    [UdonSynced, FieldChangeCallback(nameof(OnOpenChanged))]
    private bool _isOpen;

    public float openAngle = 90f;
    public float animSpeed = 2f;
    private Quaternion _closedRot;
    private Quaternion _openRot;

    void Start()
    {
        _closedRot = transform.rotation;
        _openRot = _closedRot * Quaternion.Euler(0, openAngle, 0);
    }

    public override void Interact()
    {
        if (!Networking.IsOwner(gameObject))
            Networking.SetOwner(Networking.LocalPlayer, gameObject);
        _isOpen = !_isOpen;
        RequestSerialization();
    }

    private void OnOpenChanged()
    {
        // Actualizar visual en todos los clientes
    }

    void Update()
    {
        Quaternion target = _isOpen ? _openRot : _closedRot;
        transform.rotation = Quaternion.Slerp(transform.rotation, target, Time.deltaTime * animSpeed);
    }
}
```
