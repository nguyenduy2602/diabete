import json
from pathlib import Path

import numpy as np

SPEC = {
    "states": [0, 1, 2],
    "actions": [0, 1, 2],
    "alpha": 0.1,
    "gamma": 0.9,
    "epsilon": 0.15,
    "max_steps": 8,
    "matching_success": 0.85,
    "other_success": 0.2,
    "success_reward": 1.0,
    "failure_reward": -0.2,
    "purpose": "Educational lesson simulation only; no medical decisions.",
}


def transition(state, action, rng):
    success = rng.random() < (0.85 if action == state else 0.20)
    return (
        min(2, state + 1) if success else state,
        1.0 if success else -0.2,
        bool(success and state == 2),
    )


def evaluate(policy, seed=123, episodes=1000):
    rng = np.random.default_rng(seed)
    rewards = []
    steps = []
    completed = 0
    for _ in range(episodes):
        state = 0
        total = 0
        for step in range(8):
            action = int(rng.integers(3)) if policy is None else int(policy[state])
            state, reward, done = transition(state, action, rng)
            total += reward
            if done:
                completed += 1
                break
        rewards.append(total)
        steps.append(step + 1)
    return {
        "mean_reward": float(np.mean(rewards)),
        "mean_steps": float(np.mean(steps)),
        "completion_rate": completed / episodes,
        "episodes": episodes,
        "seed": seed,
    }


def simulate(episodes=1500, seed=42, epsilon=0.15):
    rng = np.random.default_rng(seed)
    q = np.zeros((3, 3))
    rewards = []
    for episode in range(episodes):
        state = 0
        total = 0
        for _ in range(8):
            action = (
                int(rng.integers(3))
                if rng.random() < epsilon
                else int(q[state].argmax())
            )
            next_state, reward, done = transition(state, action, rng)
            q[state, action] += 0.1 * (
                reward + (0 if done else 0.9 * q[next_state].max()) - q[state, action]
            )
            state = next_state
            total += reward
            if done:
                break
        rewards.append({"episode": episode + 1, "reward": total, "epsilon": epsilon})
    policy = q.argmax(axis=1).tolist()
    return {
        "spec": {**SPEC, "epsilon": epsilon},
        "episodes": episodes,
        "seed": seed,
        "q_table": q.tolist(),
        "policy": policy,
        "rewards": rewards,
        "evaluation": {
            name: evaluate(p)
            for name, p in [
                ("learned", policy),
                ("fixed_0", [0] * 3),
                ("fixed_1", [1] * 3),
                ("fixed_2", [2] * 3),
                ("random", None),
            ]
        },
    }


def prepared_policy():
    return json.loads(
        Path(__file__).with_name("policy.json").read_text(encoding="utf-8")
    )
