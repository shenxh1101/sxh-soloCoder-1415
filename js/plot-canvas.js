const PlotCanvas = (function() {
    let canvas = null;
    let ctx = null;
    let width = 0;
    let height = 0;
    
    let state = {
        coordinateSystem: 'cartesian',
        viewport: {
            xMin: -10,
            xMax: 10,
            yMin: -10,
            yMax: 10,
            scale: 1,
            offsetX: 0,
            offsetY: 0
        },
        curves: [],
        showGrid: true,
        showAxes: true,
        showKeyPoints: false,
        scatterData: [],
        fitCurve: null
    };

    let mouseState = {
        isDragging: false,
        lastX: 0,
        lastY: 0
    };

    let onCoordinateChange = null;
    let onZoomChange = null;

    function init(canvasElement) {
        canvas = canvasElement;
        ctx = canvas.getContext('2d');
        
        resize();
        window.addEventListener('resize', resize);
        
        setupMouseEvents();
        
        redraw();
    }

    function resize() {
        const rect = canvas.parentElement.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        
        width = rect.width;
        height = rect.height;
        
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        
        ctx.scale(dpr, dpr);
        
        redraw();
    }

    function setupMouseEvents() {
        canvas.addEventListener('mousedown', handleMouseDown);
        canvas.addEventListener('mousemove', handleMouseMove);
        canvas.addEventListener('mouseup', handleMouseUp);
        canvas.addEventListener('mouseleave', handleMouseUp);
        canvas.addEventListener('wheel', handleWheel, { passive: false });
        
        canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
        canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
        canvas.addEventListener('touchend', handleTouchEnd);
    }

    function handleMouseDown(e) {
        mouseState.isDragging = true;
        mouseState.lastX = e.clientX;
        mouseState.lastY = e.clientY;
        canvas.style.cursor = 'grabbing';
    }

    function handleMouseMove(e) {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        updateCoordinateDisplay(x, y);
        
        if (mouseState.isDragging) {
            const dx = e.clientX - mouseState.lastX;
            const dy = e.clientY - mouseState.lastY;
            
            pan(dx, dy);
            
            mouseState.lastX = e.clientX;
            mouseState.lastY = e.clientY;
        }
    }

    function handleMouseUp() {
        mouseState.isDragging = false;
        canvas.style.cursor = 'grab';
    }

    function handleWheel(e) {
        e.preventDefault();
        
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        const factor = e.deltaY > 0 ? 0.9 : 1.1;
        zoomAt(factor, x, y);
    }

    function handleTouchStart(e) {
        e.preventDefault();
        if (e.touches.length === 1) {
            mouseState.isDragging = true;
            mouseState.lastX = e.touches[0].clientX;
            mouseState.lastY = e.touches[0].clientY;
        }
    }

    function handleTouchMove(e) {
        e.preventDefault();
        if (mouseState.isDragging && e.touches.length === 1) {
            const dx = e.touches[0].clientX - mouseState.lastX;
            const dy = e.touches[0].clientY - mouseState.lastY;
            
            pan(dx, dy);
            
            mouseState.lastX = e.touches[0].clientX;
            mouseState.lastY = e.touches[0].clientY;
        }
    }

    function handleTouchEnd() {
        mouseState.isDragging = false;
    }

    function pan(dx, dy) {
        const viewport = state.viewport;
        const xRange = viewport.xMax - viewport.xMin;
        const yRange = viewport.yMax - viewport.yMin;
        
        const dxWorld = (dx / width) * xRange;
        const dyWorld = (dy / height) * yRange;
        
        viewport.xMin -= dxWorld;
        viewport.xMax -= dxWorld;
        viewport.yMin += dyWorld;
        viewport.yMax += dyWorld;
        
        viewport.offsetX -= dx;
        viewport.offsetY -= dy;
        
        redraw();
    }

    function zoomAt(factor, x, y) {
        const viewport = state.viewport;
        const centerX = screenToWorldX(x);
        const centerY = screenToWorldY(y);
        
        viewport.xMin = centerX - (centerX - viewport.xMin) / factor;
        viewport.xMax = centerX + (viewport.xMax - centerX) / factor;
        viewport.yMin = centerY - (centerY - viewport.yMin) / factor;
        viewport.yMax = centerY + (viewport.yMax - centerY) / factor;
        
        viewport.scale *= factor;
        
        if (onZoomChange) {
            onZoomChange(viewport.scale * 100);
        }
        
        redraw();
    }

    function zoom(factor) {
        const centerX = (state.viewport.xMin + state.viewport.xMax) / 2;
        const centerY = (state.viewport.yMin + state.viewport.yMax) / 2;
        const centerScreenX = worldToScreenX(centerX);
        const centerScreenY = worldToScreenY(centerY);
        zoomAt(factor, centerScreenX, centerScreenY);
    }

    function updateCoordinateDisplay(x, y) {
        const worldX = screenToWorldX(x);
        const worldY = screenToWorldY(y);
        
        const display = document.getElementById('coord-display');
        if (display) {
            if (state.coordinateSystem === 'cartesian') {
                display.textContent = `x: ${Utils.formatNumber(worldX, 2)}, y: ${Utils.formatNumber(worldY, 2)}`;
            } else {
                const r = Math.sqrt(worldX * worldX + worldY * worldY);
                const theta = Math.atan2(worldY, worldX);
                display.textContent = `r: ${Utils.formatNumber(r, 2)}, θ: ${Utils.formatNumber(theta * 180 / Math.PI, 1)}°`;
            }
        }
    }

    function resetView() {
        state.viewport = {
            xMin: -10,
            xMax: 10,
            yMin: -10,
            yMax: 10,
            scale: 1,
            offsetX: 0,
            offsetY: 0
        };
        
        if (onZoomChange) {
            onZoomChange(100);
        }
        
        redraw();
    }

    function setCoordinateSystem(type) {
        state.coordinateSystem = type;
        
        if (type === 'polar') {
            state.viewport = {
                xMin: -5,
                xMax: 5,
                yMin: -5,
                yMax: 5,
                scale: 1,
                offsetX: 0,
                offsetY: 0
            };
            if (onZoomChange) {
                onZoomChange(100);
            }
        }
        
        if (onCoordinateChange) {
            onCoordinateChange(type);
        }
        
        redraw();
    }

    function setShowGrid(show) {
        state.showGrid = show;
        redraw();
    }

    function setShowAxes(show) {
        state.showAxes = show;
        redraw();
    }

    function setShowKeyPoints(show) {
        state.showKeyPoints = show;
        redraw();
    }

    function addCurve(curveConfig) {
        if (state.curves.length >= 3) {
            return null;
        }
        
        const curve = {
            id: Utils.generateId(),
            formula: curveConfig.formula || '',
            expression: curveConfig.expression || '',
            color: curveConfig.color || getDefaultColor(state.curves.length),
            lineStyle: curveConfig.lineStyle || 'solid',
            lineWidth: curveConfig.lineWidth || 2,
            visible: curveConfig.visible !== false,
            independentVar: curveConfig.independentVar || 'x',
            range: {
                min: curveConfig.range?.min ?? -10,
                max: curveConfig.range?.max ?? 10
            },
            step: curveConfig.step ?? 0.1
        };
        
        state.curves.push(curve);
        redraw();
        
        return curve;
    }

    function removeCurve(curveId) {
        state.curves = state.curves.filter(c => c.id !== curveId);
        redraw();
    }

    function updateCurve(curveId, config) {
        const curve = state.curves.find(c => c.id === curveId);
        if (curve) {
            Object.assign(curve, config);
            redraw();
        }
        return curve;
    }

    function getCurves() {
        return [...state.curves];
    }

    function getCurveCount() {
        return state.curves.length;
    }

    function getDefaultColor(index) {
        const colors = ['#00d4ff', '#f59e0b', '#10b981'];
        return colors[index % colors.length];
    }

    function setScatterData(points) {
        state.scatterData = points;
        redraw();
    }

    function setFitCurve(fitResult) {
        state.fitCurve = fitResult;
        redraw();
    }

    function clearScatter() {
        state.scatterData = [];
        state.fitCurve = null;
        redraw();
    }

    function redraw() {
        if (!ctx) return;
        
        ctx.clearRect(0, 0, width, height);
        
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, width, height);
        
        if (state.showGrid) {
            drawGrid();
        }
        
        if (state.showAxes) {
            drawAxes();
        }
        
        if (state.scatterData.length > 0) {
            drawScatter();
        }
        
        if (state.fitCurve) {
            drawFitCurve();
        }
        
        state.curves.forEach(curve => {
            if (curve.visible) {
                drawCurve(curve);
            }
        });
        
        if (state.showKeyPoints) {
            drawKeyPoints();
        }
    }

    function drawGrid() {
        if (state.coordinateSystem === 'cartesian') {
            drawCartesianGrid();
        } else {
            drawPolarGrid();
        }
    }

    function drawCartesianGrid() {
        const viewport = state.viewport;
        const xStep = calculateGridStep(viewport.xMax - viewport.xMin);
        const yStep = calculateGridStep(viewport.yMax - viewport.yMin);
        
        ctx.strokeStyle = 'rgba(51, 65, 85, 0.5)';
        ctx.lineWidth = 1;
        
        ctx.beginPath();
        for (let x = Math.ceil(viewport.xMin / xStep) * xStep; x <= viewport.xMax; x += xStep) {
            const screenX = worldToScreenX(x);
            ctx.moveTo(screenX, 0);
            ctx.lineTo(screenX, height);
        }
        
        for (let y = Math.ceil(viewport.yMin / yStep) * yStep; y <= viewport.yMax; y += yStep) {
            const screenY = worldToScreenY(y);
            ctx.moveTo(0, screenY);
            ctx.lineTo(width, screenY);
        }
        ctx.stroke();
        
        ctx.fillStyle = '#64748b';
        ctx.font = '11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        
        for (let x = Math.ceil(viewport.xMin / xStep) * xStep; x <= viewport.xMax; x += xStep) {
            if (Math.abs(x) > 0.0001) {
                const screenX = worldToScreenX(x);
                const label = formatGridLabel(x);
                const yAxisY = worldToScreenY(0);
                const labelY = Utils.clamp(yAxisY + 5, 5, height - 15);
                ctx.fillText(label, screenX, labelY);
            }
        }
        
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        
        for (let y = Math.ceil(viewport.yMin / yStep) * yStep; y <= viewport.yMax; y += yStep) {
            if (Math.abs(y) > 0.0001) {
                const screenY = worldToScreenY(y);
                const label = formatGridLabel(y);
                const xAxisX = worldToScreenX(0);
                const labelX = Utils.clamp(xAxisX - 5, 30, width - 5);
                ctx.fillText(label, labelX, screenY);
            }
        }
    }

    function drawPolarGrid() {
        const centerX = width / 2;
        const centerY = height / 2;
        const rMax = Math.min(width, height) / 2 * 0.9;
        
        ctx.strokeStyle = 'rgba(51, 65, 85, 0.5)';
        ctx.lineWidth = 1;
        
        for (let i = 1; i <= 5; i++) {
            const r = (rMax * i) / 5;
            ctx.beginPath();
            ctx.arc(centerX, centerY, r, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        for (let i = 0; i < 12; i++) {
            const angle = (i * Math.PI) / 6;
            const x2 = centerX + rMax * Math.cos(angle);
            const y2 = centerY - rMax * Math.sin(angle);
            
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.lineTo(x2, y2);
            ctx.stroke();
        }
        
        ctx.fillStyle = '#64748b';
        ctx.font = '11px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        
        for (let i = 1; i <= 5; i++) {
            const r = (rMax * i) / 5;
            const val = (i / 5) * (state.viewport.xMax || 10);
            ctx.fillText(val.toFixed(1), centerX + r + 5, centerY);
        }
    }

    function drawAxes() {
        if (state.coordinateSystem === 'cartesian') {
            drawCartesianAxes();
        } else {
            drawPolarAxes();
        }
    }

    function drawCartesianAxes() {
        const yAxisX = worldToScreenX(0);
        const xAxisY = worldToScreenY(0);
        
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        
        if (yAxisX >= 0 && yAxisX <= width) {
            ctx.beginPath();
            ctx.moveTo(yAxisX, 0);
            ctx.lineTo(yAxisX, height);
            ctx.stroke();
            
            ctx.fillStyle = '#64748b';
            ctx.beginPath();
            ctx.moveTo(yAxisX, 8);
            ctx.lineTo(yAxisX - 5, 18);
            ctx.lineTo(yAxisX + 5, 18);
            ctx.closePath();
            ctx.fill();
            
            ctx.fillStyle = '#94a3b8';
            ctx.font = '12px Inter, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText('y', yAxisX + 8, 10);
        }
        
        if (xAxisY >= 0 && xAxisY <= height) {
            ctx.beginPath();
            ctx.moveTo(0, xAxisY);
            ctx.lineTo(width, xAxisY);
            ctx.stroke();
            
            ctx.fillStyle = '#64748b';
            ctx.beginPath();
            ctx.moveTo(width - 8, xAxisY);
            ctx.lineTo(width - 18, xAxisY - 5);
            ctx.lineTo(width - 18, xAxisY + 5);
            ctx.closePath();
            ctx.fill();
            
            ctx.fillStyle = '#94a3b8';
            ctx.font = '12px Inter, sans-serif';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'bottom';
            ctx.fillText('x', width - 10, xAxisY - 8);
        }
    }

    function drawPolarAxes() {
        const centerX = width / 2;
        const centerY = height / 2;
        
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.arc(centerX, centerY, 4, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#94a3b8';
        ctx.font = '12px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('O', centerX + 8, centerY + 5);
    }

    function drawCurve(curve) {
        if (state.coordinateSystem === 'cartesian') {
            drawCartesianCurve(curve);
        } else {
            drawPolarCurve(curve);
        }
    }

    function drawCartesianCurve(curve) {
        const { expression, independentVar, range, step, color, lineStyle, lineWidth } = curve;
        
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        
        if (lineStyle === 'dashed') {
            ctx.setLineDash([8, 4]);
        } else if (lineStyle === 'dotted') {
            ctx.setLineDash([2, 3]);
        } else {
            ctx.setLineDash([]);
        }
        
        ctx.beginPath();
        let firstPoint = true;
        let lastY = null;
        
        for (let x = range.min; x <= range.max; x += step) {
            const y = Utils.safeEvaluate(expression, independentVar, x);
            
            if (isFinite(y)) {
                const screenX = worldToScreenX(x);
                const screenY = worldToScreenY(y);
                
                if (firstPoint || (lastY !== null && Math.abs(y - lastY) > (state.viewport.yMax - state.viewport.yMin) * 2)) {
                    ctx.moveTo(screenX, screenY);
                    firstPoint = false;
                } else {
                    ctx.lineTo(screenX, screenY);
                }
                
                lastY = y;
            } else {
                firstPoint = true;
                lastY = null;
            }
        }
        
        ctx.stroke();
        ctx.setLineDash([]);
    }

    function drawPolarCurve(curve) {
        const { expression, independentVar, range, step, color, lineStyle, lineWidth } = curve;
        
        const centerX = width / 2;
        const centerY = height / 2;
        const scale = Math.min(width, height) / 2 / (state.viewport.xMax || 10);
        
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        
        if (lineStyle === 'dashed') {
            ctx.setLineDash([8, 4]);
        } else if (lineStyle === 'dotted') {
            ctx.setLineDash([2, 3]);
        } else {
            ctx.setLineDash([]);
        }
        
        ctx.beginPath();
        let firstPoint = true;
        
        for (let theta = range.min; theta <= range.max; theta += step) {
            const r = Utils.safeEvaluate(expression, independentVar, theta);
            
            if (isFinite(r) && r >= 0) {
                const x = centerX + r * scale * Math.cos(theta);
                const y = centerY - r * scale * Math.sin(theta);
                
                if (firstPoint) {
                    ctx.moveTo(x, y);
                    firstPoint = false;
                } else {
                    ctx.lineTo(x, y);
                }
            } else {
                firstPoint = true;
            }
        }
        
        ctx.stroke();
        ctx.setLineDash([]);
    }

    function drawScatter() {
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1;
        
        state.scatterData.forEach(p => {
            const screenX = worldToScreenX(p.x);
            const screenY = worldToScreenY(p.y);
            
            ctx.beginPath();
            ctx.arc(screenX, screenY, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        });
    }

    function drawFitCurve() {
        if (!state.fitCurve) return;
        
        const { predict, degree } = state.fitCurve;
        const viewport = state.viewport;
        
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.lineCap = 'round';
        
        ctx.beginPath();
        let firstPoint = true;
        const step = (viewport.xMax - viewport.xMin) / 500;
        
        for (let x = viewport.xMin; x <= viewport.xMax; x += step) {
            const y = predict(x);
            
            if (isFinite(y)) {
                const screenX = worldToScreenX(x);
                const screenY = worldToScreenY(y);
                
                if (firstPoint) {
                    ctx.moveTo(screenX, screenY);
                    firstPoint = false;
                } else {
                    ctx.lineTo(screenX, screenY);
                }
            }
        }
        
        ctx.stroke();
        ctx.setLineDash([]);
    }

    function drawKeyPoints() {
        state.curves.forEach(curve => {
            if (!curve.visible) return;
            
            const { expression, independentVar, range, step, color } = curve;
            
            ctx.fillStyle = color;
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2;
            
            for (let x = range.min; x <= range.max; x += step * 10) {
                const y = Utils.safeEvaluate(expression, independentVar, x);
                
                if (isFinite(y) && y >= state.viewport.yMin && y <= state.viewport.yMax) {
                    const screenX = worldToScreenX(x);
                    const screenY = worldToScreenY(y);
                    
                    ctx.beginPath();
                    ctx.arc(screenX, screenY, 3, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                }
            }
        });
    }

    function calculateGridStep(range) {
        const rawStep = range / 10;
        const magnitude = Math.pow(10, Math.floor(Math.log10(Math.abs(rawStep)) || 1));
        const normalized = rawStep / magnitude;
        
        if (normalized <= 1) return magnitude;
        if (normalized <= 2) return 2 * magnitude;
        if (normalized <= 5) return 5 * magnitude;
        return 10 * magnitude;
    }

    function formatGridLabel(value) {
        if (Math.abs(value) < 0.0001) return '0';
        if (Math.abs(value) >= 1000) return value.toExponential(0);
        if (Math.abs(value) < 0.01) return value.toExponential(0);
        if (Number.isInteger(value)) return value.toString();
        return parseFloat(value.toFixed(2)).toString();
    }

    function worldToScreenX(x) {
        return ((x - state.viewport.xMin) / (state.viewport.xMax - state.viewport.xMin)) * width;
    }

    function worldToScreenY(y) {
        return height - ((y - state.viewport.yMin) / (state.viewport.yMax - state.viewport.yMin)) * height;
    }

    function screenToWorldX(screenX) {
        return state.viewport.xMin + (screenX / width) * (state.viewport.xMax - state.viewport.xMin);
    }

    function screenToWorldY(screenY) {
        return state.viewport.yMin + ((height - screenY) / height) * (state.viewport.yMax - state.viewport.yMin);
    }

    function getState() {
        const stateCopy = {
            coordinateSystem: state.coordinateSystem,
            viewport: state.viewport,
            curves: state.curves,
            showGrid: state.showGrid,
            showAxes: state.showAxes,
            showKeyPoints: state.showKeyPoints,
            scatterData: state.scatterData
        };
        
        if (state.fitCurve) {
            stateCopy.fitCurve = {
                coefficients: [...state.fitCurve.coefficients],
                rSquared: state.fitCurve.rSquared,
                degree: state.fitCurve.degree
            };
        } else {
            stateCopy.fitCurve = null;
        }
        
        return JSON.parse(JSON.stringify(stateCopy));
    }

    function setState(savedState) {
        if (savedState.coordinateSystem) {
            state.coordinateSystem = savedState.coordinateSystem;
        }
        if (savedState.viewport) {
            state.viewport = { ...savedState.viewport };
        }
        if (savedState.curves) {
            state.curves = [...savedState.curves];
        }
        if (typeof savedState.showGrid === 'boolean') {
            state.showGrid = savedState.showGrid;
        }
        if (typeof savedState.showAxes === 'boolean') {
            state.showAxes = savedState.showAxes;
        }
        if (typeof savedState.showKeyPoints === 'boolean') {
            state.showKeyPoints = savedState.showKeyPoints;
        }
        if (savedState.scatterData) {
            state.scatterData = [...savedState.scatterData];
        }
        if (savedState.fitCurve && savedState.fitCurve.coefficients) {
            state.fitCurve = {
                coefficients: [...savedState.fitCurve.coefficients],
                rSquared: savedState.fitCurve.rSquared,
                degree: savedState.fitCurve.degree,
                predict: function(x) {
                    let result = 0;
                    for (let i = 0; i < this.coefficients.length; i++) {
                        result += this.coefficients[i] * Math.pow(x, i);
                    }
                    return result;
                }.bind({ coefficients: savedState.fitCurve.coefficients })
            };
        } else {
            state.fitCurve = null;
        }
        
        redraw();
    }

    function getCanvas() {
        return canvas;
    }

    function setOnCoordinateChange(callback) {
        onCoordinateChange = callback;
    }

    function setOnZoomChange(callback) {
        onZoomChange = callback;
    }

    function fitToData() {
        if (state.scatterData.length === 0 && state.curves.length === 0) return;
        
        let xMin = Infinity, xMax = -Infinity;
        let yMin = Infinity, yMax = -Infinity;
        
        state.scatterData.forEach(p => {
            xMin = Math.min(xMin, p.x);
            xMax = Math.max(xMax, p.x);
            yMin = Math.min(yMin, p.y);
            yMax = Math.max(yMax, p.y);
        });
        
        if (xMin === Infinity) {
            xMin = -10; xMax = 10;
            yMin = -10; yMax = 10;
        }
        
        const xPadding = (xMax - xMin) * 0.1 || 1;
        const yPadding = (yMax - yMin) * 0.1 || 1;
        
        state.viewport.xMin = xMin - xPadding;
        state.viewport.xMax = xMax + xPadding;
        state.viewport.yMin = yMin - yPadding;
        state.viewport.yMax = yMax + yPadding;
        
        redraw();
    }

    return {
        init,
        resize,
        redraw,
        addCurve,
        removeCurve,
        updateCurve,
        getCurves,
        getCurveCount,
        setCoordinateSystem,
        setShowGrid,
        setShowAxes,
        setShowKeyPoints,
        setScatterData,
        setFitCurve,
        clearScatter,
        zoom,
        zoomAt,
        pan,
        resetView,
        getState,
        setState,
        getCanvas,
        worldToScreenX,
        worldToScreenY,
        screenToWorldX,
        screenToWorldY,
        setOnCoordinateChange,
        setOnZoomChange,
        fitToData
    };
})();
