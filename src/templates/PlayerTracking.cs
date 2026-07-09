using UdonSharp;
using UnityEngine;
using VRC.SDKBase;
using VRC.Udon;

/**
 * Tracks player positions and triggers zone-based events.
 */
[UdonBehaviourSyncMode(BehaviourSyncMode.NoVariableSync)]
public class PlayerTracking : UdonSharpBehaviour
{
    public Transform[] zones;
    public float checkInterval = 0.5f;
    public UdonSharpBehaviour[] zoneListeners;

    private VRCPlayerApi[] _players;
    private int[] _playerZones;
    private int _playerCount;

    void Start()
    {
        _players = new VRCPlayerApi[80];
        _playerZones = new int[80];
        SendCustomEventDelayedSeconds(nameof(CheckPlayers), checkInterval);
    }

    public void CheckPlayers()
    {
        _playerCount = VRCPlayerApi.GetPlayerCount();
        VRCPlayerApi.GetPlayers(_players);

        for (int i = 0; i < _playerCount; i++)
        {
            if (_players[i] == null) continue;
            Vector3 pos = _players[i].GetPosition();
            int zone = GetZoneForPosition(pos);

            if (zone != _playerZones[i])
            {
                _playerZones[i] = zone;
                if (_players[i].isLocal && zoneListeners != null)
                {
                    for (int j = 0; j < zoneListeners.Length; j++)
                    {
                        if (zoneListeners[j] != null)
                        {
                            zoneListeners[j].SendCustomEvent("OnZoneChanged");
                        }
                    }
                }
            }
        }

        SendCustomEventDelayedSeconds(nameof(CheckPlayers), checkInterval);
    }

    private int GetZoneForPosition(Vector3 position)
    {
        for (int i = 0; i < zones.Length; i++)
        {
            if (zones[i] == null) continue;
            float dist = Vector3.Distance(position, zones[i].position);
            if (dist < 5f) return i;
        }
        return -1;
    }

    public override void OnPlayerJoined(VRCPlayerApi player)
    {
        if (player.isLocal)
        {
            SendCustomEventDelayedSeconds(nameof(CheckPlayers), 1f);
        }
    }
}
