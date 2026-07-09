using UdonSharp;
using UnityEngine;
using VRC.SDKBase;
using VRC.Udon;

/**
 * Interactive door with synced open/close state and smooth animation.
 */
[UdonBehaviourSyncMode(BehaviourSyncMode.Manual)]
public class Door : UdonSharpBehaviour
{
    [UdonSynced, FieldChangeCallback(nameof(OnOpenChanged))]
    private bool _isOpen;

    public float openAngle = 90f;
    public float animSpeed = 3f;
    public AudioSource openSound;
    public AudioSource closeSound;

    private Quaternion _closedRotation;
    private Quaternion _openRotation;

    void Start()
    {
        _closedRotation = transform.localRotation;
        _openRotation = _closedRotation * Quaternion.Euler(0f, openAngle, 0f);
    }

    public override void Interact()
    {
        if (!Networking.IsOwner(gameObject))
        {
            Networking.SetOwner(Networking.LocalPlayer, gameObject);
        }
        _isOpen = !_isOpen;
        RequestSerialization();
    }

    private void OnOpenChanged()
    {
        if (_isOpen && openSound != null) openSound.Play();
        else if (!_isOpen && closeSound != null) closeSound.Play();
    }

    void Update()
    {
        Quaternion target = _isOpen ? _openRotation : _closedRotation;
        transform.localRotation = Quaternion.Slerp(transform.localRotation, target, Time.deltaTime * animSpeed);
    }
}
