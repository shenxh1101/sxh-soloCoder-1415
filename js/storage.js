const Storage = (function() {
    const STORAGE_KEY = 'math_plotter_saves';

    function getAllSaves() {
        try {
            const data = localStorage.getItem(STORAGE_KEY);
            return data ? JSON.parse(data) : {};
        } catch (e) {
            console.error('Failed to load saves:', e);
            return {};
        }
    }

    function saveState(name, state) {
        const saves = getAllSaves();
        saves[name] = {
            ...state,
            savedAt: Date.now()
        };
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(saves));
            return true;
        } catch (e) {
            console.error('Failed to save state:', e);
            return false;
        }
    }

    function loadState(name) {
        const saves = getAllSaves();
        return saves[name] || null;
    }

    function deleteSave(name) {
        const saves = getAllSaves();
        delete saves[name];
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(saves));
            return true;
        } catch (e) {
            console.error('Failed to delete save:', e);
            return false;
        }
    }

    function listSaves() {
        const saves = getAllSaves();
        return Object.keys(saves).map(name => ({
            name,
            savedAt: saves[name].savedAt
        })).sort((a, b) => b.savedAt - a.savedAt);
    }

    function exportJSON(state, filename) {
        const json = JSON.stringify(state, null, 2);
        Utils.downloadFile(json, filename, 'application/json');
    }

    function importJSON(file) {
        return Utils.readFile(file).then(text => {
            try {
                return JSON.parse(text);
            } catch (e) {
                throw new Error('Invalid JSON file');
            }
        });
    }

    function formatDate(timestamp) {
        const date = new Date(timestamp);
        return date.toLocaleString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    return {
        getAllSaves,
        saveState,
        loadState,
        deleteSave,
        listSaves,
        exportJSON,
        importJSON,
        formatDate
    };
})();
