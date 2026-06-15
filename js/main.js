document.addEventListener('DOMContentLoaded', function() {
    initApp();
});

function initApp() {
    const formulaPreview = document.getElementById('formula-preview');
    const canvas = document.getElementById('plot-canvas');
    
    FormulaEditor.init(formulaPreview);
    PlotCanvas.init(canvas);
    
    setupFormulaEditorEvents();
    setupPlotToolbarEvents();
    setupCurveManagement();
    setupDataFitting();
    setupStorage();
    setupExport();
    setupExamples();
    
    PlotCanvas.setOnZoomChange(updateZoomDisplay);
    PlotCanvas.setOnCoordinateChange(updateCoordDisplay);
    
    updateCurveCount();
    setStatus('就绪');
    
    setTimeout(() => {
        PlotCanvas.resize();
    }, 100);
}

function setupFormulaEditorEvents() {
    document.querySelectorAll('.op-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const op = this.dataset.op;
            const value = this.dataset.value;
            
            switch (op) {
                case 'number':
                    FormulaEditor.insertNumber(value);
                    break;
                case 'variable':
                    FormulaEditor.insertVariable(value);
                    break;
                case 'operator':
                    FormulaEditor.insertOperator(value);
                    break;
                case 'paren':
                    FormulaEditor.insertParen(value);
                    break;
                case 'function':
                    FormulaEditor.insertFunction(value);
                    break;
            }
        });
    });
    
    document.getElementById('btn-backspace').addEventListener('click', () => {
        FormulaEditor.backspace();
    });
    
    document.getElementById('btn-clear').addEventListener('click', () => {
        FormulaEditor.clear();
    });
    
    document.getElementById('btn-undo').addEventListener('click', () => {
        FormulaEditor.undo();
    });
    
    document.getElementById('btn-redo').addEventListener('click', () => {
        FormulaEditor.redo();
    });
    
    document.getElementById('independent-var').addEventListener('change', function() {
        FormulaEditor.setIndependentVar(this.value);
    });
    
    document.getElementById('btn-add-curve').addEventListener('click', addCurveFromEditor);
    
    document.addEventListener('keydown', function(e) {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
        
        if (e.key === 'Backspace') {
            e.preventDefault();
            FormulaEditor.backspace();
        } else if (e.key === 'Delete') {
            e.preventDefault();
            FormulaEditor.clear();
        } else if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
            e.preventDefault();
            if (e.shiftKey) {
                FormulaEditor.redo();
            } else {
                FormulaEditor.undo();
            }
        } else if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
            e.preventDefault();
            FormulaEditor.redo();
        } else if (/^[0-9]$/.test(e.key)) {
            FormulaEditor.insertNumber(e.key);
        } else if (/^[a-zA-Z]$/.test(e.key)) {
            FormulaEditor.insertVariable(e.key.toLowerCase());
        } else if (['+', '-', '*', '/'].includes(e.key)) {
            FormulaEditor.insertOperator(e.key);
        } else if (e.key === '(' || e.key === ')') {
            FormulaEditor.insertParen(e.key);
        } else if (e.key === '.') {
            FormulaEditor.insertNumber('.');
        } else if (e.key === '^') {
            e.preventDefault();
            FormulaEditor.insertFunction('^');
        }
    });
}

function addCurveFromEditor() {
    if (FormulaEditor.isEmpty()) {
        setStatus('请先构建公式', 'warning');
        return;
    }
    
    if (PlotCanvas.getCurveCount() >= 3) {
        setStatus('最多只能添加3条曲线', 'warning');
        return;
    }
    
    const expression = FormulaEditor.getExpression();
    const latex = FormulaEditor.getLatex();
    const independentVar = document.getElementById('independent-var').value;
    const rangeMin = parseFloat(document.getElementById('range-min').value);
    const rangeMax = parseFloat(document.getElementById('range-max').value);
    const step = parseFloat(document.getElementById('step').value);
    
    if (!isValidExpression(expression)) {
        setStatus('公式无法计算，请检查公式是否正确', 'error');
        return;
    }
    
    const curve = PlotCanvas.addCurve({
        formula: latex,
        expression: expression,
        independentVar: independentVar,
        range: { min: rangeMin, max: rangeMax },
        step: step
    });
    
    if (curve) {
        renderCurveList();
        updateCurveCount();
        setStatus(`已添加曲线 ${PlotCanvas.getCurveCount()}/3`);
    }
}

function isValidExpression(expr) {
    try {
        const testVal = Utils.safeEvaluate(expr, 'x', 1);
        return isFinite(testVal);
    } catch (e) {
        return false;
    }
}

function setupPlotToolbarEvents() {
    document.getElementById('btn-cartesian').addEventListener('click', function() {
        setCoordinateSystem('cartesian');
    });
    
    document.getElementById('btn-polar').addEventListener('click', function() {
        setCoordinateSystem('polar');
    });
    
    document.getElementById('btn-grid').addEventListener('click', function() {
        const active = this.classList.toggle('active');
        PlotCanvas.setShowGrid(active);
    });
    
    document.getElementById('btn-axes').addEventListener('click', function() {
        const active = this.classList.toggle('active');
        PlotCanvas.setShowAxes(active);
    });
    
    document.getElementById('btn-keypoints').addEventListener('click', function() {
        const active = this.classList.toggle('active');
        PlotCanvas.setShowKeyPoints(active);
    });
    
    document.getElementById('btn-zoom-in').addEventListener('click', () => {
        PlotCanvas.zoom(1.2);
    });
    
    document.getElementById('btn-zoom-out').addEventListener('click', () => {
        PlotCanvas.zoom(0.8);
    });
    
    document.getElementById('btn-reset-view').addEventListener('click', () => {
        PlotCanvas.resetView();
        updateZoomDisplay(100);
    });
}

function setCoordinateSystem(type) {
    PlotCanvas.setCoordinateSystem(type);
    
    document.querySelectorAll('[data-coord]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.coord === type);
    });
    
    document.getElementById('status-coord').textContent = 
        type === 'cartesian' ? '直角坐标' : '极坐标';
    
    const coordDisplay = document.getElementById('coord-display');
    if (coordDisplay) {
        coordDisplay.textContent = type === 'cartesian' 
            ? 'x: 0.00, y: 0.00' 
            : 'r: 0.00, θ: 0.0°';
    }
}

function updateZoomDisplay(zoomPercent) {
    const percent = Math.round(zoomPercent);
    document.getElementById('zoom-level').textContent = percent + '%';
    document.getElementById('status-zoom').textContent = percent + '%';
}

function updateCoordDisplay(x, y) {
}

function setupCurveManagement() {
    renderCurveList();
}

function renderCurveList() {
    const curves = PlotCanvas.getCurves();
    const listEl = document.getElementById('curves-list');
    
    if (curves.length === 0) {
        listEl.innerHTML = `
            <div class="empty-state">
                <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M18.7 8l-5.1 5.2-2.8-2.7L7 14.3"/></svg>
                <p>暂无曲线</p>
                <span>在左侧构建公式后点击"添加到绘图"</span>
            </div>
        `;
        return;
    }
    
    listEl.innerHTML = curves.map((curve, index) => `
        <div class="curve-item" data-id="${curve.id}">
            <div class="curve-color" style="background: ${curve.color}" title="点击更换颜色"></div>
            <div class="curve-info">
                <div class="curve-formula" title="${curve.formula || curve.expression}">
                    ${curve.formula ? curve.formula : curve.expression}
                </div>
                <div class="curve-style">
                    ${getLineStyleLabel(curve.lineStyle)} · ${curve.independentVar}
                </div>
            </div>
            <div class="curve-actions">
                <button class="curve-btn ${curve.visible ? 'active' : ''}" title="${curve.visible ? '隐藏' : '显示'}" data-action="toggle">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                </button>
                <button class="curve-btn" title="切换线型" data-action="style">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="2" x2="22" y1="12" y2="12"/></svg>
                </button>
                <button class="curve-btn danger" title="删除" data-action="delete">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                </button>
            </div>
        </div>
    `).join('');
    
    listEl.querySelectorAll('.curve-item').forEach(item => {
        const curveId = item.dataset.id;
        const curve = curves.find(c => c.id === curveId);
        
        item.querySelector('.curve-color').addEventListener('click', () => {
            cycleColor(curveId);
        });
        
        item.querySelectorAll('.curve-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const action = btn.dataset.action;
                handleCurveAction(curveId, action);
            });
        });
    });
}

function handleCurveAction(curveId, action) {
    switch (action) {
        case 'toggle':
            const curves = PlotCanvas.getCurves();
            const curve = curves.find(c => c.id === curveId);
            if (curve) {
                PlotCanvas.updateCurve(curveId, { visible: !curve.visible });
                renderCurveList();
            }
            break;
        case 'style':
            cycleLineStyle(curveId);
            break;
        case 'delete':
            PlotCanvas.removeCurve(curveId);
            renderCurveList();
            updateCurveCount();
            setStatus('已删除曲线');
            break;
    }
}

function cycleColor(curveId) {
    const colors = ['#00d4ff', '#f59e0b', '#10b981', '#a855f7', '#ec4899', '#f97316'];
    const curves = PlotCanvas.getCurves();
    const curve = curves.find(c => c.id === curveId);
    
    if (curve) {
        const currentIndex = colors.indexOf(curve.color);
        const nextIndex = (currentIndex + 1) % colors.length;
        PlotCanvas.updateCurve(curveId, { color: colors[nextIndex] });
        renderCurveList();
    }
}

function cycleLineStyle(curveId) {
    const styles = ['solid', 'dashed', 'dotted'];
    const curves = PlotCanvas.getCurves();
    const curve = curves.find(c => c.id === curveId);
    
    if (curve) {
        const currentIndex = styles.indexOf(curve.lineStyle);
        const nextIndex = (currentIndex + 1) % styles.length;
        PlotCanvas.updateCurve(curveId, { lineStyle: styles[nextIndex] });
        renderCurveList();
    }
}

function getLineStyleLabel(style) {
    const labels = {
        'solid': '实线',
        'dashed': '虚线',
        'dotted': '点线'
    };
    return labels[style] || style;
}

function updateCurveCount() {
    const count = PlotCanvas.getCurveCount();
    document.getElementById('curve-count').textContent = `${count}/3`;
}

function setupDataFitting() {
    document.getElementById('csv-file').addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            DataFitting.loadCSV(file).then(points => {
                PlotCanvas.setScatterData(points);
                document.getElementById('btn-fit').disabled = false;
                setStatus(`已导入 ${points.length} 个数据点`);
                PlotCanvas.fitToData();
            }).catch(err => {
                setStatus('导入失败：' + err.message, 'error');
            });
        }
    });
    
    document.getElementById('poly-degree').addEventListener('change', function() {
        DataFitting.setDegree(parseInt(this.value));
    });
    
    document.getElementById('btn-fit').addEventListener('click', function() {
        try {
            const degree = parseInt(document.getElementById('poly-degree').value);
            const result = DataFitting.fit(degree);
            
            PlotCanvas.setFitCurve(result);
            
            document.getElementById('fit-result').style.display = 'block';
            document.getElementById('fit-formula').textContent = DataFitting.getFitFormula();
            document.getElementById('fit-r2').textContent = result.rSquared.toFixed(4);
            
            setStatus(`拟合完成，R² = ${result.rSquared.toFixed(4)}`);
        } catch (err) {
            setStatus(err.message, 'error');
        }
    });
}

function setupStorage() {
    document.getElementById('btn-save').addEventListener('click', openSaveModal);
    document.getElementById('btn-load').addEventListener('click', openLoadModal);
    
    document.getElementById('modal-close-save').addEventListener('click', closeSaveModal);
    document.getElementById('btn-cancel-save').addEventListener('click', closeSaveModal);
    document.getElementById('btn-confirm-save').addEventListener('click', handleSave);
    
    document.getElementById('modal-close-load').addEventListener('click', closeLoadModal);
    document.getElementById('btn-cancel-load').addEventListener('click', closeLoadModal);
    
    document.getElementById('save-modal').addEventListener('click', function(e) {
        if (e.target === this) closeSaveModal();
    });
    
    document.getElementById('load-modal').addEventListener('click', function(e) {
        if (e.target === this) closeLoadModal();
    });
}

function openSaveModal() {
    document.getElementById('save-modal').style.display = 'flex';
    document.getElementById('save-name').value = '';
    document.getElementById('save-name').focus();
    renderSavedList('saved-list', false);
}

function closeSaveModal() {
    document.getElementById('save-modal').style.display = 'none';
}

function openLoadModal() {
    document.getElementById('load-modal').style.display = 'flex';
    renderSavedList('load-list', true);
}

function closeLoadModal() {
    document.getElementById('load-modal').style.display = 'none';
}

function renderSavedList(containerId, withLoad) {
    const container = document.getElementById(containerId);
    const saves = Storage.listSaves();
    
    if (saves.length === 0) {
        container.innerHTML = `
            <div class="empty-state small">
                <p>暂无保存的配置</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = saves.map(save => `
        <div class="saved-item" data-name="${save.name}">
            <div class="saved-item-info">
                <div class="saved-item-name">${save.name}</div>
                <div class="saved-item-date">${Storage.formatDate(save.savedAt)}</div>
            </div>
            <div class="saved-item-actions">
                ${withLoad ? `
                    <button class="saved-item-btn" title="加载" data-action="load">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
                    </button>
                ` : ''}
                <button class="saved-item-btn danger" title="删除" data-action="delete">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                </button>
            </div>
        </div>
    `).join('');
    
    container.querySelectorAll('.saved-item').forEach(item => {
        const name = item.dataset.name;
        
        if (withLoad) {
            item.addEventListener('click', () => {
                loadSavedState(name);
            });
        }
        
        item.querySelectorAll('.saved-item-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const action = btn.dataset.action;
                
                if (action === 'load') {
                    loadSavedState(name);
                } else if (action === 'delete') {
                    if (confirm(`确定要删除配置"${name}"吗？`)) {
                        Storage.deleteSave(name);
                        renderSavedList(containerId, withLoad);
                        setStatus('已删除配置');
                    }
                }
            });
        });
    });
}

function handleSave() {
    const name = document.getElementById('save-name').value.trim();
    
    if (!name) {
        setStatus('请输入配置名称', 'warning');
        return;
    }
    
    const state = getAppState();
    Storage.saveState(name, state);
    
    closeSaveModal();
    setStatus(`已保存配置：${name}`);
}

function getAppState() {
    return {
        formula: {
            tokens: FormulaEditor.getTokens(),
            independentVar: FormulaEditor.getIndependentVar()
        },
        plot: PlotCanvas.getState(),
        fitting: DataFitting.getState(),
        editorSettings: {
            rangeMin: document.getElementById('range-min').value,
            rangeMax: document.getElementById('range-max').value,
            step: document.getElementById('step').value
        }
    };
}

function loadSavedState(name) {
    const savedState = Storage.loadState(name);
    
    if (!savedState) {
        setStatus('加载失败', 'error');
        return;
    }
    
    if (savedState.formula) {
        if (savedState.formula.tokens) {
            FormulaEditor.setTokens(savedState.formula.tokens);
        }
        if (savedState.formula.independentVar) {
            FormulaEditor.setIndependentVar(savedState.formula.independentVar);
            document.getElementById('independent-var').value = savedState.formula.independentVar;
        }
    }
    
    if (savedState.plot) {
        PlotCanvas.setState(savedState.plot);
        renderCurveList();
        updateCurveCount();
        
        const coordType = savedState.plot?.coordinateSystem || 'cartesian';
        
        document.querySelectorAll('[data-coord]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.coord === coordType);
        });
        
        document.getElementById('status-coord').textContent = 
            coordType === 'cartesian' ? '直角坐标' : '极坐标';
        
        if (savedState.plot.viewport) {
            updateZoomDisplay(savedState.plot.viewport.scale * 100);
        }
    }
    
    if (savedState.fitting) {
        DataFitting.setState(savedState.fitting);
        if (savedState.fitting.scatterData && savedState.fitting.scatterData.length > 0) {
            PlotCanvas.setScatterData(savedState.fitting.scatterData);
            document.getElementById('btn-fit').disabled = false;
        }
        if (savedState.fitting.fitResult) {
            const result = DataFitting.getFitResult();
            PlotCanvas.setFitCurve(result);
            document.getElementById('fit-result').style.display = 'block';
            document.getElementById('fit-formula').textContent = DataFitting.getFitFormula();
            document.getElementById('fit-r2').textContent = DataFitting.getRSquared().toFixed(4);
        }
    }
    
    if (savedState.editorSettings) {
        if (savedState.editorSettings.rangeMin) {
            document.getElementById('range-min').value = savedState.editorSettings.rangeMin;
        }
        if (savedState.editorSettings.rangeMax) {
            document.getElementById('range-max').value = savedState.editorSettings.rangeMax;
        }
        if (savedState.editorSettings.step) {
            document.getElementById('step').value = savedState.editorSettings.step;
        }
    }
    
    closeLoadModal();
    setStatus(`已加载配置：${name}`);
}

function setupExport() {
    document.getElementById('btn-export-png').addEventListener('click', () => {
        const canvas = PlotCanvas.getCanvas();
        ExportModule.exportPNG(canvas, 'math-plot.png');
        setStatus('已导出PNG');
    });
    
    document.getElementById('btn-export-svg').addEventListener('click', () => {
        const state = PlotCanvas.getState();
        const canvas = PlotCanvas.getCanvas();
        const rect = canvas.getBoundingClientRect();
        ExportModule.exportSVG(state, rect.width, rect.height, 'math-plot.svg');
        setStatus('已导出SVG');
    });
}

function setupExamples() {
    document.querySelectorAll('.example-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const example = this.dataset.example;
            loadExample(example);
        });
    });
}

function loadExample(type) {
    const examples = {
        'sin': {
            expression: 'sin(x)',
            latex: '\\sin(x)',
            independentVar: 'x',
            rangeMin: -10,
            rangeMax: 10,
            step: 0.05,
            coordinateSystem: 'cartesian'
        },
        'quadratic': {
            expression: 'x^2',
            latex: 'x^{2}',
            independentVar: 'x',
            rangeMin: -5,
            rangeMax: 5,
            step: 0.05,
            coordinateSystem: 'cartesian'
        },
        'cubic': {
            expression: 'x^3 - x',
            latex: 'x^{3} - x',
            independentVar: 'x',
            rangeMin: -3,
            rangeMax: 3,
            step: 0.05,
            coordinateSystem: 'cartesian'
        },
        'exponential': {
            expression: 'exp(x)/10',
            latex: 'e^{x}/10',
            independentVar: 'x',
            rangeMin: -5,
            rangeMax: 3,
            step: 0.05,
            coordinateSystem: 'cartesian'
        },
        'polar1': {
            expression: '1 + cos(theta)',
            latex: '1 + \\cos(\\theta)',
            independentVar: 'θ',
            rangeMin: 0,
            rangeMax: 6.283185307,
            step: 0.02,
            coordinateSystem: 'polar'
        }
    };
    
    const example = examples[type];
    if (!example) return;
    
    if (PlotCanvas.getCurveCount() >= 3) {
        setStatus('最多只能添加3条曲线', 'warning');
        return;
    }
    
    document.getElementById('independent-var').value = example.independentVar;
    document.getElementById('range-min').value = example.rangeMin;
    document.getElementById('range-max').value = example.rangeMax;
    document.getElementById('step').value = example.step;
    FormulaEditor.setIndependentVar(example.independentVar);
    
    if (example.coordinateSystem) {
        setCoordinateSystem(example.coordinateSystem);
    }
    
    const curve = PlotCanvas.addCurve({
        formula: example.latex,
        expression: example.expression,
        independentVar: example.independentVar === 'θ' ? 'theta' : example.independentVar,
        range: { min: example.rangeMin, max: example.rangeMax },
        step: example.step
    });
    
    if (curve) {
        renderCurveList();
        updateCurveCount();
        setStatus(`已添加示例曲线`);
    }
}

function setStatus(text, type = 'info') {
    const statusEl = document.getElementById('status-text');
    statusEl.textContent = text;
    statusEl.className = '';
    
    if (type === 'warning') {
        statusEl.style.color = '#f59e0b';
    } else if (type === 'error') {
        statusEl.style.color = '#ef4444';
    } else if (type === 'success') {
        statusEl.style.color = '#10b981';
    } else {
        statusEl.style.color = '';
    }
}
