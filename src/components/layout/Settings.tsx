import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { getSetting, setSetting, downloadExportedData, uploadAndImportData, initializeDefaultSettings } from '@/lib/db';
import { RiMoonLine, RiSunLine } from '@remixicon/react';

export function Settings() {
  const [workHoursPerDay, setWorkHoursPerDay] = useState('8.5');
  const [workStartHour, setWorkStartHour] = useState('9');
  const [workEndHour, setWorkEndHour] = useState('17.5');
  const [saved, setSaved] = useState(false);
  const [importStatus, setImportStatus] = useState<string>('');
  const [darkMode, setDarkMode] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const load = async () => {
      await initializeDefaultSettings();
      setWorkHoursPerDay(await getSetting('workHoursPerDay') || '8.5');
      setWorkStartHour(await getSetting('workStartHour') || '9');
      setWorkEndHour(await getSetting('workEndHour') || '17.5');
      
      const savedDarkMode = await getSetting('darkMode');
      const isDark = savedDarkMode === 'true';
      setDarkMode(isDark);
      if (isDark) {
        document.documentElement.classList.add('dark');
      }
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

  const handleExport = () => {
    downloadExportedData();
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      await uploadAndImportData(file);
      setImportStatus('Data imported successfully!');
      window.location.reload();
    } catch (err) {
      setImportStatus('Failed to import: ' + (err instanceof Error ? err.message : 'Unknown error'));
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const toggleDarkMode = async () => {
    const newValue = !darkMode;
    setDarkMode(newValue);
    await setSetting('darkMode', newValue.toString());
    if (newValue) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  return (
    <div className="space-y-4 max-w-md">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Configure work hours and preferences</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>
            Customize how the app looks
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Dark Mode</Label>
              <p className="text-sm text-muted-foreground">
                Enable dark theme
              </p>
            </div>
            <Button
              variant={darkMode ? 'default' : 'outline'}
              size="sm"
              onClick={toggleDarkMode}
            >
              {darkMode ? (
                <>
                  <RiMoonLine className="h-4 w-4 mr-2" />
                  Dark
                </>
              ) : (
                <>
                  <RiSunLine className="h-4 w-4 mr-2" />
                  Light
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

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

      <Card>
        <CardHeader>
          <CardTitle>Data Management</CardTitle>
          <CardDescription>
            Export or import your data
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Button onClick={handleExport} variant="outline">
              Export Data
            </Button>
            <Button
              onClick={() => fileInputRef.current?.click()}
              variant="outline"
            >
              Import Data
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImport}
              className="hidden"
            />
          </div>
          {importStatus && (
            <p className="text-sm text-muted-foreground">{importStatus}</p>
          )}
          <p className="text-xs text-muted-foreground">
            Import will replace all existing data with the imported data.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
