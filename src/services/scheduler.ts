import db from '../database/db.js';
import { organizerService } from './organizer/index.js';
import { fileWatcher } from './fileWatcher.js';

interface Schedule {
    type: 'organize' | 'cleanup';
    cron?: string; // e.g. "0 9 * * *" for daily at 9am
    intervalMinutes?: number;
    enabled: boolean;
    lastRun?: number;
}

export class SchedulerService {
    private timers: Map<string, NodeJS.Timeout> = new Map();
    private schedules: Schedule[] = [
        { type: 'organize', intervalMinutes: 60, enabled: false }, // Default: hourly, disabled
        { type: 'cleanup', intervalMinutes: 1440, enabled: false } // Default: daily, disabled
    ];

    constructor() {
        this.loadSchedules();
    }

    private loadSchedules() {
        // ideally load from DB 'settings' table
        const stmt = db.prepare("SELECT value FROM settings WHERE key = 'schedules'");
        const result = stmt.get() as { value: string } | undefined;
        if (result) {
            try {
                this.schedules = JSON.parse(result.value);
            } catch (e) {
                console.error("Failed to parse schedules settings", e);
            }
        }
    }

    saveSchedules() {
        const stmt = db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('schedules', ?)");
        stmt.run(JSON.stringify(this.schedules));
        this.restartSchedules();
    }

    getSchedules() {
        return this.schedules;
    }

    updateSchedule(type: 'organize' | 'cleanup', intervalMinutes: number, enabled: boolean) {
        const schedule = this.schedules.find(s => s.type === type);
        if (schedule) {
            schedule.intervalMinutes = intervalMinutes;
            schedule.enabled = enabled;
            this.saveSchedules();
        }
    }

    start() {
        console.log('⏰ Starting Scheduler Service...');
        this.restartSchedules();
    }

    private restartSchedules() {
        // clear existing
        for (const timer of this.timers.values()) {
            clearInterval(timer);
        }
        this.timers.clear();

        this.schedules.forEach(schedule => {
            if (schedule.enabled && schedule.intervalMinutes) {
                console.log(`⏰ Scheduled ${schedule.type} every ${schedule.intervalMinutes} minutes`);

                const timer = setInterval(() => {
                    this.runTask(schedule.type);
                }, schedule.intervalMinutes * 60 * 1000);

                this.timers.set(schedule.type, timer);
            }
        });
    }

    private async runTask(type: 'organize' | 'cleanup') {
        console.log(`⏰ Running scheduled task: ${type}`);
        if (type === 'organize') {
            await fileWatcher.scanAll();
        } else if (type === 'cleanup') {
            // Placeholder for cleanup logic
            console.log("Cleanup task triggered (stub)");
        }
    }

    stop() {
        for (const timer of this.timers.values()) {
            clearInterval(timer);
        }
        this.timers.clear();
    }
}

export const schedulerService = new SchedulerService();
