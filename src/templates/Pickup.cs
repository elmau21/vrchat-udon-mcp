using UdonSharp;
using UnityEngine;
using VRC.SDKBase;
using VRC.Udon;

/**
 * Networked pickup object with optional return-to-spawn behavior.
 */
[UdonBehaviourSyncMode(BehaviourSyncMode.Continuous)]
public class Pickup : UdonSharpBehaviour
{
    public Vector3 spawnPosition;
    public Quaternion spawnRotation;
    public bool returnOnDrop = true;
    public float returnDelay = 5f;

    private bool _isHeld;
    private VRC_Pickup _pickup;

    void Start()
    {
        _pickup = (VRC_Pickup)GetComponent(typeof(VRC_Pickup));
        spawnPosition = transform.position;
        spawnRotation = transform.rotation;
    }

    public override void OnPickup()
    {
        _isHeld = true;
    }

    public override void OnDrop()
    {
        _isHeld = false;
        if (returnOnDrop)
        {
            SendCustomEventDelayedSeconds(nameof(ReturnToSpawn), returnDelay);
        }
    }

    public void ReturnToSpawn()
    {
        if (_isHeld) return;
        if (!Networking.IsOwner(gameObject))
        {
            Networking.SetOwner(Networking.LocalPlayer, gameObject);
        }
        transform.position = spawnPosition;
        transform.rotation = spawnRotation;
    }
}
