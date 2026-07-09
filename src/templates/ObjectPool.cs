using UdonSharp;
using UnityEngine;
using VRC.SDKBase;
using VRC.Udon;

/**
 * Object pool for efficient spawning without Instantiate/Destroy.
 */
[UdonBehaviourSyncMode(BehaviourSyncMode.NoVariableSync)]
public class ObjectPool : UdonSharpBehaviour
{
    public GameObject[] pool;
    private int _nextIndex;
    private bool[] _inUse;

    void Start()
    {
        _inUse = new bool[pool.Length];
        for (int i = 0; i < pool.Length; i++)
        {
            if (pool[i] != null)
            {
                pool[i].SetActive(false);
            }
        }
    }

    public GameObject Spawn(Vector3 position, Quaternion rotation)
    {
        for (int i = 0; i < pool.Length; i++)
        {
            int index = (_nextIndex + i) % pool.Length;
            if (!_inUse[index] && pool[index] != null)
            {
                _inUse[index] = true;
                _nextIndex = (index + 1) % pool.Length;
                pool[index].transform.position = position;
                pool[index].transform.rotation = rotation;
                pool[index].SetActive(true);
                return pool[index];
            }
        }
        return null;
    }

    public void Despawn(GameObject obj)
    {
        for (int i = 0; i < pool.Length; i++)
        {
            if (pool[i] == obj)
            {
                _inUse[i] = false;
                obj.SetActive(false);
                return;
            }
        }
    }

    public void DespawnAfter(GameObject obj, float delay)
    {
        // Store reference and despawn via delayed event
        SendCustomEventDelayedSeconds(nameof(DespawnAllInactive), delay);
    }

    public void DespawnAllInactive()
    {
        for (int i = 0; i < pool.Length; i++)
        {
            if (_inUse[i] && pool[i] != null && !pool[i].activeSelf)
            {
                _inUse[i] = false;
            }
        }
    }
}
