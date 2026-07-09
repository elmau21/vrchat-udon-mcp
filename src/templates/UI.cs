using UdonSharp;
using UnityEngine;
using VRC.SDKBase;
using VRC.Udon;

/**
 * UI controller for world menus and HUD elements.
 */
[UdonBehaviourSyncMode(BehaviourSyncMode.NoVariableSync)]
public class UI : UdonSharpBehaviour
{
    public GameObject menuPanel;
    public GameObject hudPanel;
    public bool startWithMenuHidden = true;

    private bool _menuVisible;

    void Start()
    {
        if (menuPanel != null)
        {
            menuPanel.SetActive(!startWithMenuHidden);
            _menuVisible = !startWithMenuHidden;
        }
        if (hudPanel != null)
        {
            hudPanel.SetActive(true);
        }
    }

    public void ToggleMenu()
    {
        _menuVisible = !_menuVisible;
        if (menuPanel != null)
        {
            menuPanel.SetActive(_menuVisible);
        }
    }

    public void ShowMenu()
    {
        _menuVisible = true;
        if (menuPanel != null) menuPanel.SetActive(true);
    }

    public void HideMenu()
    {
        _menuVisible = false;
        if (menuPanel != null) menuPanel.SetActive(false);
    }

    public void SetHudVisible(bool visible)
    {
        if (hudPanel != null) hudPanel.SetActive(visible);
    }

    public void UpdateScoreText(int score)
    {
        Debug.Log($"Score updated: {score}");
    }
}
