using UdonSharp;
using UnityEngine;
using VRC.SDKBase;
using VRC.Udon;

/**
 * Leaderboard manager with synced scores and local display.
 */
[UdonBehaviourSyncMode(BehaviourSyncMode.Manual)]
public class Leaderboard : UdonSharpBehaviour
{
    [UdonSynced] private int _topScore;
    [UdonSynced] private int _topPlayerId;
    [UdonSynced] private int _entryCount;

    public int maxEntries = 10;

    public void SubmitScore(int score)
    {
        VRCPlayerApi player = Networking.LocalPlayer;
        if (player == null) return;

        if (score > _topScore)
        {
            if (!Networking.IsOwner(gameObject))
            {
                Networking.SetOwner(player, gameObject);
            }
            _topScore = score;
            _topPlayerId = player.playerId;
            _entryCount++;
            RequestSerialization();
        }
    }

    public int GetTopScore()
    {
        return _topScore;
    }

    public string GetTopPlayerName()
    {
        VRCPlayerApi topPlayer = VRCPlayerApi.GetPlayerById(_topPlayerId);
        if (topPlayer != null)
        {
            return topPlayer.displayName;
        }
        return "Unknown";
    }

    public override void OnDeserialization()
    {
        UpdateDisplay();
    }

    private void UpdateDisplay()
    {
        Debug.Log($"Top Score: {_topScore} by {GetTopPlayerName()}");
    }
}
