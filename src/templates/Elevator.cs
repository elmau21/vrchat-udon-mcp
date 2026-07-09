using UdonSharp;
using UnityEngine;
using VRC.SDKBase;
using VRC.Udon;

/**
 * Multi-floor elevator with synced floor selection and smooth movement.
 */
[UdonBehaviourSyncMode(BehaviourSyncMode.Manual)]
public class Elevator : UdonSharpBehaviour
{
    [UdonSynced, FieldChangeCallback(nameof(OnFloorChanged))]
    private int _targetFloor;

    public Transform[] floors;
    public float moveSpeed = 2f;
    public AudioSource moveSound;
    public AudioSource arriveSound;

    private bool _isMoving;

    public void CallElevator(int floorIndex)
    {
        if (floorIndex < 0 || floorIndex >= floors.Length) return;
        if (!Networking.IsOwner(gameObject))
        {
            Networking.SetOwner(Networking.LocalPlayer, gameObject);
        }
        _targetFloor = floorIndex;
        RequestSerialization();
    }

    private void OnFloorChanged()
    {
        if (!_isMoving)
        {
            SendCustomEventDelayedSeconds(nameof(MoveToFloor), 0.1f);
        }
    }

    public void MoveToFloor()
    {
        if (_targetFloor < 0 || _targetFloor >= floors.Length) return;
        _isMoving = true;
        if (moveSound != null) moveSound.Play();
        SendCustomEventDelayedSeconds(nameof(ArriveAtFloor), 2f);
    }

    public void ArriveAtFloor()
    {
        transform.position = floors[_targetFloor].position;
        _isMoving = false;
        if (moveSound != null) moveSound.Stop();
        if (arriveSound != null) arriveSound.Play();
    }

    void Update()
    {
        if (_isMoving && _targetFloor < floors.Length)
        {
            Vector3 target = floors[_targetFloor].position;
            transform.position = Vector3.MoveTowards(transform.position, target, moveSpeed * Time.deltaTime);
        }
    }
}
