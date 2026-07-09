using UdonSharp;
using UnityEngine;
using VRC.SDKBase;
using VRC.Udon;

/**
 * Persistence manager using PlayerData API for cross-session data.
 */
[UdonBehaviourSyncMode(BehaviourSyncMode.NoVariableSync)]
public class Persistence : UdonSharpBehaviour
{
    private const string KEY_SCORE = "score";
    private const string KEY_LEVEL = "level";
    private const string KEY_VISITED = "visited";

    private int _localScore;
    private int _localLevel;
    private bool _dataLoaded;

    public override void OnPlayerRestored(VRCPlayerApi player)
    {
        if (!player.isLocal) return;
        _localScore = PlayerData.GetInt(player, KEY_SCORE);
        _localLevel = PlayerData.GetInt(player, KEY_LEVEL);
        _dataLoaded = true;
    }

    public void SaveScore(int score)
    {
        VRCPlayerApi player = Networking.LocalPlayer;
        if (player == null) return;
        _localScore = score;
        PlayerData.SetInt(KEY_SCORE, score);
    }

    public void SaveLevel(int level)
    {
        VRCPlayerApi player = Networking.LocalPlayer;
        if (player == null) return;
        _localLevel = level;
        PlayerData.SetInt(KEY_LEVEL, level);
    }

    public void MarkVisited()
    {
        VRCPlayerApi player = Networking.LocalPlayer;
        if (player == null) return;
        PlayerData.SetBool(KEY_VISITED, true);
    }

    public int GetScore()
    {
        return _localScore;
    }

    public int GetLevel()
    {
        return _localLevel;
    }

    public bool IsDataLoaded()
    {
        return _dataLoaded;
    }
}
