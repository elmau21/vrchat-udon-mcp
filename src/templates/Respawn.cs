using UdonSharp;
using UnityEngine;
using VRC.SDKBase;
using VRC.Udon;

/**
 * Respawn point that teleports players on trigger enter.
 */
[UdonBehaviourSyncMode(BehaviourSyncMode.NoVariableSync)]
public class Respawn : UdonSharpBehaviour
{
    public Transform respawnPoint;
    public bool useTrigger = true;
    public float respawnDelay = 0f;

    void Start()
    {
        if (respawnPoint == null)
        {
            respawnPoint = transform;
        }
    }

    public override void OnPlayerTriggerEnter(VRCPlayerApi player)
    {
        if (!useTrigger) return;
        if (player.isLocal)
        {
            if (respawnDelay > 0f)
            {
                SendCustomEventDelayedSeconds(nameof(DoRespawn), respawnDelay);
            }
            else
            {
                DoRespawn();
            }
        }
    }

    public void DoRespawn()
    {
        Networking.LocalPlayer.TeleportTo(
            respawnPoint.position,
            respawnPoint.rotation
        );
    }

    public override void Interact()
    {
        if (!useTrigger)
        {
            DoRespawn();
        }
    }
}
