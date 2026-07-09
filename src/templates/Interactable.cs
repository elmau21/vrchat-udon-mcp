using UdonSharp;
using UnityEngine;
using VRC.SDKBase;
using VRC.Udon;

/**
 * Generic interactable object with cooldown and networked state.
 */
[UdonBehaviourSyncMode(BehaviourSyncMode.Manual)]
public class Interactable : UdonSharpBehaviour
{
    [UdonSynced, FieldChangeCallback(nameof(OnStateChanged))]
    private bool _isActivated;

    public float cooldown = 1f;
    public AudioSource activateSound;
    public GameObject[] activateObjects;

    private bool _onCooldown;

    public override void Interact()
    {
        if (_onCooldown) return;

        if (!Networking.IsOwner(gameObject))
        {
            Networking.SetOwner(Networking.LocalPlayer, gameObject);
        }

        _isActivated = !_isActivated;
        RequestSerialization();
        _onCooldown = true;
        SendCustomEventDelayedSeconds(nameof(ResetCooldown), cooldown);
    }

    private void OnStateChanged()
    {
        if (activateSound != null)
        {
            activateSound.Play();
        }
        for (int i = 0; i < activateObjects.Length; i++)
        {
            if (activateObjects[i] != null)
            {
                activateObjects[i].SetActive(_isActivated);
            }
        }
    }

    public void ResetCooldown()
    {
        _onCooldown = false;
    }
}
