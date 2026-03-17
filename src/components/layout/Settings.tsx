import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { getSetting, setSetting } from '@/lib/db';

export function Settings() {
  const [workHoursPerDay, setWorkHoursPerDay] = useState('8.5');
  const [workStartHour, setWorkStartHour] = useState('9');
  const [workEndHour, setWorkEndHour] = useState('17.5');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const load = async () => {
      setWorkHoursPerDay(await getSetting('workHoursPerDay') || '8.5');
      setWorkStartHour(await getSetting('workStartHour') || '9');
      setWorkEndHour(await getSetting('workEndHour') || '17.5');
    };
    load();
  }, []);

  const handleSave = async () => {
    await setSetting('workHoursPerDay', workHoursPerDay);
    await setSetting('workStartHour', workStartHour);
    await setSetting('workEndHour', workEndHour);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-4 max-w-md">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Configure work hours and preferences</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Work Hours</CardTitle>
          <CardDescription>
            Set your daily working hours for time tracking
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="workHours">Hours per day</Label>
            <Input
              id="workHours"
              type="number"
              step="0.5"
              min="1"
              max="24"
              value={workHoursPerDay}
              onChange={(e) => setWorkHoursPerDay(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Total working hours per day (e.g., 8.5 for 8 hours 30 minutes)
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="startHour">Start hour</Label>
              <Input
                id="startHour"
                type="number"
                min="0"
                max="23"
                value={workStartHour}
                onChange={(e) => setWorkStartHour(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="endHour">End hour</Label>
              <Input
                id="endHour"
                type="number"
                min="0"
                max="23"
                value={workEndHour}
                onChange={(e) => setWorkEndHour(e.target.value)}
              />
            </div>
          </div>

          <Button onClick={handleSave}>
            {saved ? 'Saved!' : 'Save Settings'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
