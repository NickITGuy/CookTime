'use client';

import { FormEvent, useMemo, useState } from 'react';

type CookItem = {
  id: number;
  name: string;
  cookMinutes: number;
  turnAfterMinutes?: number;
};

type ScheduleEntry = {
  id: number;
  name: string;
  cookMinutes: number;
  startTime: Date;
  readyTime: Date;
  turnTime?: Date;
};

type TimelineEvent = {
  id: string;
  time: Date;
  label: string;
  detail: string;
};

const pad = (value: number): string => value.toString().padStart(2, '0');

const formatForInput = (date: Date): string => {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const formatClock = (date: Date): string =>
  date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit'
  });

const describeDistance = (date: Date): string => {
  const diffMinutes = Math.round((date.getTime() - Date.now()) / 60_000);

  if (Math.abs(diffMinutes) < 1) {
    return 'now';
  }

  if (diffMinutes > 0) {
    return `in ${diffMinutes} min`;
  }

  return `${Math.abs(diffMinutes)} min ago`;
};

const createDefaultReadyTime = (): string => {
  const ready = new Date();
  ready.setHours(ready.getHours() + 1, 0, 0, 0);
  return formatForInput(ready);
};

const EXAMPLE_ITEMS: Omit<CookItem, 'id'>[] = [
  { name: 'Oven chips', cookMinutes: 25 },
  { name: 'Chicken dinos', cookMinutes: 18, turnAfterMinutes: 9 }
];

export default function Home() {
  const [items, setItems] = useState<CookItem[]>([]);
  const [name, setName] = useState('');
  const [cookMinutes, setCookMinutes] = useState('');
  const [turnAfterMinutes, setTurnAfterMinutes] = useState('');
  const [targetReadyTime, setTargetReadyTime] = useState(createDefaultReadyTime);
  const [error, setError] = useState<string>('');

  const parsedReadyTime = useMemo(() => {
    const date = new Date(targetReadyTime);
    return Number.isNaN(date.getTime()) ? undefined : date;
  }, [targetReadyTime]);

  const schedule = useMemo<ScheduleEntry[]>(() => {
    if (!parsedReadyTime) {
      return [];
    }

    return items
      .map((item) => {
        const startTime = new Date(parsedReadyTime.getTime() - item.cookMinutes * 60_000);
        const turnTime = item.turnAfterMinutes
          ? new Date(startTime.getTime() + item.turnAfterMinutes * 60_000)
          : undefined;

        return {
          ...item,
          startTime,
          readyTime: parsedReadyTime,
          turnTime
        };
      })
      .sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
  }, [items, parsedReadyTime]);

  const timeline = useMemo<TimelineEvent[]>(() => {
    const events: TimelineEvent[] = [];

    for (const item of schedule) {
      events.push({
        id: `${item.id}-start`,
        time: item.startTime,
        label: `Put ${item.name} in the oven`,
        detail: `${item.cookMinutes} min cook time`
      });

      if (item.turnTime) {
        events.push({
          id: `${item.id}-turn`,
          time: item.turnTime,
          label: `Turn ${item.name}`,
          detail: `Halfway reminder`
        });
      }
    }

    if (parsedReadyTime && schedule.length > 0) {
      events.push({
        id: 'ready',
        time: parsedReadyTime,
        label: 'Everything should be ready',
        detail: 'Serve and enjoy'
      });
    }

    return events.sort((a, b) => a.time.getTime() - b.time.getTime());
  }, [schedule, parsedReadyTime]);

  const addItem = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    setError('');

    if (!name.trim() || !cookMinutes) {
      setError('Please provide both an item name and cook time.');
      return;
    }

    const cookValue = Number(cookMinutes);
    const turnValue = turnAfterMinutes ? Number(turnAfterMinutes) : undefined;

    if (cookValue <= 0 || Number.isNaN(cookValue)) {
      setError('Cook time must be a positive number.');
      return;
    }

    if (turnValue !== undefined && (turnValue <= 0 || Number.isNaN(turnValue) || turnValue >= cookValue)) {
      setError('Turn reminder must be greater than 0 and less than the full cook time.');
      return;
    }

    setItems((current) => [
      ...current,
      {
        id: Date.now(),
        name: name.trim(),
        cookMinutes: cookValue,
        turnAfterMinutes: turnValue
      }
    ]);

    setName('');
    setCookMinutes('');
    setTurnAfterMinutes('');
  };

  const loadExample = (): void => {
    setItems(
      EXAMPLE_ITEMS.map((item, index) => ({
        ...item,
        id: Date.now() + index
      }))
    );
    setError('');
  };

  const clearAll = (): void => {
    setItems([]);
    setError('');
  };

  const removeItem = (id: number): void => {
    setItems((current) => current.filter((item) => item.id !== id));
  };

  return (
    <main className="page">
      <section className="card">
        <h1>CookTime Planner</h1>
        <p>Set a target serving time and build your oven plan so every item finishes together.</p>

        <div className="actions">
          <button type="button" onClick={loadExample} className="ghost">
            Load chips + dinos example
          </button>
          <button type="button" onClick={clearAll} className="ghost">
            Clear all items
          </button>
        </div>

        <label className="field">
          <span>Everything ready by</span>
          <input
            type="datetime-local"
            value={targetReadyTime}
            onChange={(event) => setTargetReadyTime(event.target.value)}
          />
        </label>

        <form onSubmit={addItem} className="form">
          <label className="field">
            <span>Item name</span>
            <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Chicken dinos" required />
          </label>

          <div className="split">
            <label className="field">
              <span>Cook time (minutes)</span>
              <input
                type="number"
                min={1}
                step={1}
                value={cookMinutes}
                onChange={(event) => setCookMinutes(event.target.value)}
                placeholder="18"
                required
              />
            </label>

            <label className="field">
              <span>Turn reminder (optional)</span>
              <input
                type="number"
                min={1}
                step={1}
                value={turnAfterMinutes}
                onChange={(event) => setTurnAfterMinutes(event.target.value)}
                placeholder="9"
              />
            </label>
          </div>

          <button type="submit">Add item</button>
        </form>

        {error && <p className="error">{error}</p>}
      </section>

      <section className="card">
        <h2>Item schedule</h2>
        {!parsedReadyTime && <p className="error">Please enter a valid ready time.</p>}
        {parsedReadyTime && schedule.length === 0 && <p>Add an item to generate your schedule.</p>}

        {schedule.length > 0 && (
          <ul className="timeline">
            {schedule.map((item) => (
              <li key={item.id}>
                <div>
                  <strong>{item.name}</strong>
                  <p>Put in oven: {formatClock(item.startTime)}</p>
                  {item.turnTime && <p>Turn at: {formatClock(item.turnTime)}</p>}
                  <p>Ready at: {formatClock(item.readyTime)}</p>
                </div>
                <button onClick={() => removeItem(item.id)} className="ghost" type="button">
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2>Chronological timeline</h2>
        {timeline.length === 0 && <p>Timeline events appear once you add items.</p>}
        {timeline.length > 0 && (
          <ul className="events">
            {timeline.map((event) => (
              <li key={event.id}>
                <span className="time">{formatClock(event.time)}</span>
                <div>
                  <strong>{event.label}</strong>
                  <p>
                    {event.detail} · <em>{describeDistance(event.time)}</em>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
