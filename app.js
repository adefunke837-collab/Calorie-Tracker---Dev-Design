/* ===================================================
   CalorieFlow — Application Logic (Vanilla JS)
   Uses localStorage for persistence. No backend.
   =================================================== */

(function () {
    'use strict';

    // ─── Constants ───────────────────────────────────
    const STORAGE_KEYS = {
        ENTRIES: 'cf_entries',
        SETTINGS: 'cf_settings',
    };

    const MEAL_EMOJIS = {
        breakfast: '🌅',
        lunch: '☀️',
        dinner: '🌙',
        snack: '🍿',
    };

    const MEAL_LABELS = {
        breakfast: 'Breakfast',
        lunch: 'Lunch',
        dinner: 'Dinner',
        snack: 'Snack',
    };

    const DEFAULT_SETTINGS = {
        dailyGoal: 2000,
        userName: '',
    };

    // ─── State ───────────────────────────────────────
    let currentDate = getTodayString();
    let settings = loadSettings();

    // ─── DOM References ──────────────────────────────
    const $ = (id) => document.getElementById(id);

    const dom = {
        // Date nav
        dateLabel: $('date-label'),
        dateFull: $('date-full'),
        btnPrev: $('btn-prev-day'),
        btnNext: $('btn-next-day'),
        btnToday: $('btn-today'),

        // Progress ring
        ringProgress: $('ring-progress'),
        progressConsumed: $('progress-consumed'),
        progressGoal: $('progress-goal'),

        // Stats
        statRemaining: $('stat-remaining'),
        statConsumed: $('stat-consumed'),
        statEntries: $('stat-entries'),

        // Meal bars
        mealBreakfastCal: $('meal-breakfast-cal'),
        mealLunchCal: $('meal-lunch-cal'),
        mealDinnerCal: $('meal-dinner-cal'),
        mealSnackCal: $('meal-snack-cal'),
        mealBreakfastBar: $('meal-breakfast-bar'),
        mealLunchBar: $('meal-lunch-bar'),
        mealDinnerBar: $('meal-dinner-bar'),
        mealSnackBar: $('meal-snack-bar'),

        // Weekly chart
        weeklyChart: $('weekly-chart'),

        // Form
        entryForm: $('entry-form'),
        entryName: $('entry-name'),
        entryCalories: $('entry-calories'),
        entryMeal: $('entry-meal'),

        // Log
        logList: $('log-list'),
        emptyState: $('empty-state'),
        btnClearAll: $('btn-clear-all'),

        // Settings modal
        modalOverlay: $('modal-overlay'),
        btnSettings: $('btn-settings'),
        btnCloseModal: $('btn-close-modal'),
        settingGoal: $('setting-goal'),
        settingName: $('setting-name'),
        btnSaveSettings: $('btn-save-settings'),
        btnResetAll: $('btn-reset-all'),

        // Toast
        toastContainer: $('toast-container'),
    };

    // ─── Utility Functions ───────────────────────────
    function getTodayString() {
        return formatDateKey(new Date());
    }

    function formatDateKey(date) {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    function parseDate(dateStr) {
        const [y, m, d] = dateStr.split('-').map(Number);
        return new Date(y, m - 1, d);
    }

    function formatDateDisplay(dateStr) {
        const date = parseDate(dateStr);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        });
    }

    function getDateLabel(dateStr) {
        const today = getTodayString();
        if (dateStr === today) return 'Today';

        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        if (dateStr === formatDateKey(yesterday)) return 'Yesterday';

        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        if (dateStr === formatDateKey(tomorrow)) return 'Tomorrow';

        const date = parseDate(dateStr);
        return date.toLocaleDateString('en-US', { weekday: 'long' });
    }

    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
    }

    function getCurrentTimeString() {
        const now = new Date();
        return now.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
        });
    }

    // ─── LocalStorage Helpers ────────────────────────
    function loadAllEntries() {
        try {
            const raw = localStorage.getItem(STORAGE_KEYS.ENTRIES);
            return raw ? JSON.parse(raw) : {};
        } catch {
            return {};
        }
    }

    function saveAllEntries(allEntries) {
        localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(allEntries));
    }

    function getEntriesForDate(dateStr) {
        const all = loadAllEntries();
        return all[dateStr] || [];
    }

    function setEntriesForDate(dateStr, entries) {
        const all = loadAllEntries();
        if (entries.length === 0) {
            delete all[dateStr];
        } else {
            all[dateStr] = entries;
        }
        saveAllEntries(all);
    }

    function addEntry(dateStr, entry) {
        const entries = getEntriesForDate(dateStr);
        entries.push(entry);
        setEntriesForDate(dateStr, entries);
    }

    function deleteEntry(dateStr, entryId) {
        let entries = getEntriesForDate(dateStr);
        entries = entries.filter((e) => e.id !== entryId);
        setEntriesForDate(dateStr, entries);
    }

    function loadSettings() {
        try {
            const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
            return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
        } catch {
            return { ...DEFAULT_SETTINGS };
        }
    }

    function saveSettings(s) {
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(s));
    }

    // ─── Toast Notification ──────────────────────────
    function showToast(message, icon = '✅') {
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = `<span class="toast-icon">${icon}</span>${message}`;
        dom.toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('toast-out');
            toast.addEventListener('animationend', () => toast.remove());
        }, 2800);
    }

    // ─── Animated Counter ────────────────────────────
    function animateValue(element, start, end, duration) {
        const range = end - start;
        if (range === 0) {
            element.textContent = end;
            return;
        }
        const startTime = performance.now();
        function step(timestamp) {
            const elapsed = timestamp - startTime;
            const progress = Math.min(elapsed / duration, 1);
            // Ease out quad
            const eased = 1 - (1 - progress) * (1 - progress);
            const current = Math.round(start + range * eased);
            element.textContent = current;
            if (progress < 1) {
                requestAnimationFrame(step);
            }
        }
        requestAnimationFrame(step);
    }

    // ─── Render Functions ────────────────────────────

    /** Update the date display */
    function renderDateNav() {
        dom.dateLabel.textContent = getDateLabel(currentDate);
        dom.dateFull.textContent = formatDateDisplay(currentDate);

        const isToday = currentDate === getTodayString();
        dom.btnToday.classList.toggle('hidden', isToday);
    }

    /** Render the progress ring and stats */
    function renderProgress(entries) {
        const total = entries.reduce((sum, e) => sum + e.calories, 0);
        const goal = settings.dailyGoal;
        const remaining = Math.max(0, goal - total);
        const percent = Math.min(total / goal, 1);

        // Ring
        const circumference = 2 * Math.PI * 85; // ~534
        const offset = circumference - percent * circumference;
        dom.ringProgress.style.strokeDashoffset = offset;

        // Over-goal state
        const isOver = total > goal;
        dom.ringProgress.classList.toggle('over-goal', isOver);
        dom.statRemaining.classList.toggle('over-goal', isOver);

        // Animated numbers
        const prevConsumed = parseInt(dom.progressConsumed.textContent) || 0;
        const prevRemaining = parseInt(dom.statRemaining.textContent) || 0;
        const prevStatConsumed = parseInt(dom.statConsumed.textContent) || 0;

        animateValue(dom.progressConsumed, prevConsumed, total, 600);
        animateValue(dom.statConsumed, prevStatConsumed, total, 600);
        animateValue(dom.statRemaining, prevRemaining, isOver ? 0 : remaining, 600);

        dom.progressGoal.textContent = goal;
        dom.statEntries.textContent = entries.length;
    }

    /** Render meal breakdown bars */
    function renderMealBars(entries) {
        const goal = settings.dailyGoal;
        const mealTotals = { breakfast: 0, lunch: 0, dinner: 0, snack: 0 };

        entries.forEach((e) => {
            if (mealTotals.hasOwnProperty(e.meal)) {
                mealTotals[e.meal] += e.calories;
            }
        });

        const maxMeal = Math.max(...Object.values(mealTotals), 1);

        dom.mealBreakfastCal.textContent = `${mealTotals.breakfast} kcal`;
        dom.mealLunchCal.textContent = `${mealTotals.lunch} kcal`;
        dom.mealDinnerCal.textContent = `${mealTotals.dinner} kcal`;
        dom.mealSnackCal.textContent = `${mealTotals.snack} kcal`;

        // Bar widths relative to max meal or goal, whichever feels better
        const base = Math.max(maxMeal, goal * 0.5);
        dom.mealBreakfastBar.style.width = `${(mealTotals.breakfast / base) * 100}%`;
        dom.mealLunchBar.style.width = `${(mealTotals.lunch / base) * 100}%`;
        dom.mealDinnerBar.style.width = `${(mealTotals.dinner / base) * 100}%`;
        dom.mealSnackBar.style.width = `${(mealTotals.snack / base) * 100}%`;
    }

    /** Render 7-day weekly chart */
    function renderWeeklyChart() {
        const today = new Date();
        const todayStr = getTodayString();
        const goal = settings.dailyGoal;
        const days = [];

        for (let i = 6; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            const key = formatDateKey(d);
            const entries = getEntriesForDate(key);
            const total = entries.reduce((sum, e) => sum + e.calories, 0);
            days.push({
                key,
                label: d.toLocaleDateString('en-US', { weekday: 'short' }).substring(0, 3),
                total,
                isToday: key === todayStr,
            });
        }

        const maxCal = Math.max(...days.map((d) => d.total), goal);

        dom.weeklyChart.innerHTML = days
            .map((day) => {
                const heightPercent = maxCal > 0 ? (day.total / maxCal) * 100 : 0;
                const barClass = day.isToday ? 'today-bar' : day.total > goal ? 'over-goal' : '';
                const labelClass = day.isToday ? 'today-label' : '';
                return `
                <div class="week-bar-wrapper">
                    <span class="week-cal-label">${day.total > 0 ? day.total : ''}</span>
                    <div class="week-bar-container">
                        <div class="week-bar ${barClass}" style="height: ${heightPercent}%"></div>
                    </div>
                    <span class="week-day-label ${labelClass}">${day.label}</span>
                </div>
            `;
            })
            .join('');
    }

    /** Render the food log entries */
    function renderLog(entries) {
        // Sort newest first
        const sorted = [...entries].reverse();

        if (sorted.length === 0) {
            dom.emptyState.classList.remove('hidden');
            dom.btnClearAll.style.display = 'none';

            // Remove existing entries (but keep empty state)
            dom.logList.querySelectorAll('.log-entry').forEach((el) => el.remove());
            return;
        }

        dom.emptyState.classList.add('hidden');
        dom.btnClearAll.style.display = '';

        // Build HTML
        const html = sorted
            .map(
                (entry) => `
            <div class="log-entry" data-id="${entry.id}">
                <div class="entry-meal-icon ${entry.meal}">
                    ${MEAL_EMOJIS[entry.meal] || '🍽️'}
                </div>
                <div class="entry-info">
                    <div class="entry-food-name">${escapeHtml(entry.name)}</div>
                    <div class="entry-time">${MEAL_LABELS[entry.meal] || entry.meal}${entry.time ? ' · ' + entry.time : ''}</div>
                </div>
                <div class="entry-cal">${entry.calories} <span>kcal</span></div>
                <button class="btn-delete-entry" data-id="${entry.id}" title="Delete entry" aria-label="Delete ${escapeHtml(entry.name)}">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                </button>
            </div>
        `
            )
            .join('');

        // Remove old entries, keep empty state
        dom.logList.querySelectorAll('.log-entry').forEach((el) => el.remove());
        dom.emptyState.insertAdjacentHTML('beforebegin', html);
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    /** Master render */
    function render() {
        const entries = getEntriesForDate(currentDate);
        renderDateNav();
        renderProgress(entries);
        renderMealBars(entries);
        renderWeeklyChart();
        renderLog(entries);
    }

    // ─── Event Handlers ──────────────────────────────

    // Date navigation
    dom.btnPrev.addEventListener('click', () => {
        const d = parseDate(currentDate);
        d.setDate(d.getDate() - 1);
        currentDate = formatDateKey(d);
        render();
    });

    dom.btnNext.addEventListener('click', () => {
        const d = parseDate(currentDate);
        d.setDate(d.getDate() + 1);
        currentDate = formatDateKey(d);
        render();
    });

    dom.btnToday.addEventListener('click', () => {
        currentDate = getTodayString();
        render();
    });

    // Add entry
    dom.entryForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const name = dom.entryName.value.trim();
        const calories = parseInt(dom.entryCalories.value, 10);
        const meal = dom.entryMeal.value;

        if (!name || isNaN(calories) || calories <= 0) {
            showToast('Please fill in all fields correctly.', '⚠️');
            return;
        }

        const entry = {
            id: generateId(),
            name,
            calories,
            meal,
            time: getCurrentTimeString(),
        };

        addEntry(currentDate, entry);
        render();

        // Reset form
        dom.entryName.value = '';
        dom.entryCalories.value = '';
        dom.entryName.focus();

        showToast(`Added ${name} — ${calories} kcal`, '🎉');
    });

    // Delete entry (delegated)
    dom.logList.addEventListener('click', (e) => {
        const btn = e.target.closest('.btn-delete-entry');
        if (!btn) return;

        const id = btn.dataset.id;
        const entryEl = btn.closest('.log-entry');

        // Animate out
        entryEl.style.transition = 'all 0.3s ease';
        entryEl.style.opacity = '0';
        entryEl.style.transform = 'translateX(30px)';

        setTimeout(() => {
            deleteEntry(currentDate, id);
            render();
            showToast('Entry removed', '🗑️');
        }, 300);
    });

    // Clear all
    dom.btnClearAll.addEventListener('click', () => {
        const entries = getEntriesForDate(currentDate);
        if (entries.length === 0) return;

        if (confirm('Clear all entries for this day?')) {
            setEntriesForDate(currentDate, []);
            render();
            showToast('All entries cleared', '🗑️');
        }
    });

    // Settings modal
    dom.btnSettings.addEventListener('click', () => {
        dom.settingGoal.value = settings.dailyGoal;
        dom.settingName.value = settings.userName;
        dom.modalOverlay.classList.add('active');
    });

    function closeModal() {
        dom.modalOverlay.classList.remove('active');
    }

    dom.btnCloseModal.addEventListener('click', closeModal);
    dom.modalOverlay.addEventListener('click', (e) => {
        if (e.target === dom.modalOverlay) closeModal();
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeModal();
    });

    // Save settings
    dom.btnSaveSettings.addEventListener('click', () => {
        const goal = parseInt(dom.settingGoal.value, 10);
        if (isNaN(goal) || goal < 500 || goal > 10000) {
            showToast('Goal must be between 500 and 10,000 kcal', '⚠️');
            return;
        }

        settings.dailyGoal = goal;
        settings.userName = dom.settingName.value.trim();
        saveSettings(settings);
        closeModal();
        render();
        showToast('Settings saved!', '⚙️');
    });

    // Reset all data
    dom.btnResetAll.addEventListener('click', () => {
        if (confirm('Are you sure? This will delete ALL your tracked data permanently.')) {
            localStorage.removeItem(STORAGE_KEYS.ENTRIES);
            localStorage.removeItem(STORAGE_KEYS.SETTINGS);
            settings = { ...DEFAULT_SETTINGS };
            currentDate = getTodayString();
            closeModal();
            render();
            showToast('All data has been reset', '🔄');
        }
    });

    // ─── Keyboard Shortcuts ──────────────────────────
    document.addEventListener('keydown', (e) => {
        // Don't trigger shortcuts when typing in inputs
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;

        if (e.key === 'ArrowLeft') {
            dom.btnPrev.click();
        } else if (e.key === 'ArrowRight') {
            dom.btnNext.click();
        } else if (e.key === 't' || e.key === 'T') {
            dom.btnToday.click();
        } else if (e.key === 'n' || e.key === 'N') {
            dom.entryName.focus();
            e.preventDefault();
        }
    });

    // ─── Auto-select meal based on time of day ──────
    function autoSelectMeal() {
        const hour = new Date().getHours();
        if (hour >= 5 && hour < 11) {
            dom.entryMeal.value = 'breakfast';
        } else if (hour >= 11 && hour < 15) {
            dom.entryMeal.value = 'lunch';
        } else if (hour >= 15 && hour < 20) {
            dom.entryMeal.value = 'dinner';
        } else {
            dom.entryMeal.value = 'snack';
        }
    }

    // ─── Initialize ──────────────────────────────────
    function init() {
        autoSelectMeal();
        render();
    }

    init();
})();
