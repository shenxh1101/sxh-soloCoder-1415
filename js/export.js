const ExportModule = (function() {

    function exportPNG(canvas, filename = 'plot.png') {
        try {
            const dataURL = canvas.toDataURL('image/png');
            const link = document.createElement('a');
            link.download = filename;
            link.href = dataURL;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            return true;
        } catch (e) {
            console.error('Failed to export PNG:', e);
            return false;
        }
    }

    function exportSVG(plotState, width, height, filename = 'plot.svg') {
        const { curves, viewport, coordinateSystem, showGrid, showAxes, scatterData, fitCurve } = plotState;
        
        let svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`;
        
        svgContent += `<rect width="${width}" height="${height}" fill="#0f172a"/>`;
        
        if (showGrid) {
            svgContent += drawGridSVG(viewport, width, height, coordinateSystem);
        }
        
        if (showAxes) {
            svgContent += drawAxesSVG(viewport, width, height, coordinateSystem);
        }
        
        curves.forEach(curve => {
            if (curve.visible) {
                svgContent += drawCurveSVG(curve, viewport, width, height, coordinateSystem);
            }
        });
        
        if (scatterData && scatterData.length > 0) {
            svgContent += drawScatterSVG(scatterData, viewport, width, height, coordinateSystem);
        }
        
        if (fitCurve) {
            svgContent += drawFitCurveSVG(fitCurve, viewport, width, height);
        }
        
        svgContent += '</svg>';
        
        Utils.downloadFile(svgContent, filename, 'image/svg+xml');
        return true;
    }

    function drawGridSVG(viewport, width, height, coordinateSystem) {
        let svg = '';
        const gridColor = 'rgba(51, 65, 85, 0.5)';
        
        if (coordinateSystem === 'cartesian') {
            const xStep = calculateGridStep(viewport.xMax - viewport.xMin);
            const yStep = calculateGridStep(viewport.yMax - viewport.yMin);
            
            for (let x = Math.ceil(viewport.xMin / xStep) * xStep; x <= viewport.xMax; x += xStep) {
                const screenX = worldToScreenX(x, viewport, width);
                svg += `<line x1="${screenX}" y1="0" x2="${screenX}" y2="${height}" stroke="${gridColor}" stroke-width="1"/>`;
            }
            
            for (let y = Math.ceil(viewport.yMin / yStep) * yStep; y <= viewport.yMax; y += yStep) {
                const screenY = worldToScreenY(y, viewport, height);
                svg += `<line x1="0" y1="${screenY}" x2="${width}" y2="${screenY}" stroke="${gridColor}" stroke-width="1"/>`;
            }
        } else {
            const centerX = width / 2;
            const centerY = height / 2;
            const rMax = Math.min(width, height) / 2 * 0.9;
            
            for (let i = 1; i <= 5; i++) {
                const r = (rMax * i) / 5;
                svg += `<circle cx="${centerX}" cy="${centerY}" r="${r}" fill="none" stroke="${gridColor}" stroke-width="1"/>`;
            }
            
            for (let i = 0; i < 12; i++) {
                const angle = (i * Math.PI) / 6;
                const x2 = centerX + rMax * Math.cos(angle);
                const y2 = centerY - rMax * Math.sin(angle);
                svg += `<line x1="${centerX}" y1="${centerY}" x2="${x2}" y2="${y2}" stroke="${gridColor}" stroke-width="1"/>`;
            }
        }
        
        return svg;
    }

    function drawAxesSVG(viewport, width, height, coordinateSystem) {
        let svg = '';
        const axisColor = '#64748b';
        
        if (coordinateSystem === 'cartesian') {
            const yAxisX = worldToScreenX(0, viewport, width);
            const xAxisY = worldToScreenY(0, viewport, height);
            
            if (yAxisX >= 0 && yAxisX <= width) {
                svg += `<line x1="${yAxisX}" y1="0" x2="${yAxisX}" y2="${height}" stroke="${axisColor}" stroke-width="2"/>`;
                svg += `<polygon points="${yAxisX},8 ${yAxisX - 5},18 ${yAxisX + 5},18" fill="${axisColor}"/>`;
            }
            
            if (xAxisY >= 0 && xAxisY <= height) {
                svg += `<line x1="0" y1="${xAxisY}" x2="${width}" y2="${xAxisY}" stroke="${axisColor}" stroke-width="2"/>`;
                svg += `<polygon points="${width - 8},${xAxisY} ${width - 18},${xAxisY - 5} ${width - 18},${xAxisY + 5}" fill="${axisColor}"/>`;
            }
        } else {
            const centerX = width / 2;
            const centerY = height / 2;
            svg += `<circle cx="${centerX}" cy="${centerY}" r="3" fill="${axisColor}"/>`;
        }
        
        return svg;
    }

    function drawCurveSVG(curve, viewport, width, height, coordinateSystem) {
        let pathData = '';
        const { expression, independentVar, range, step, color, lineStyle, lineWidth } = curve;
        
        const dashArray = lineStyle === 'dashed' ? '8,4' : lineStyle === 'dotted' ? '2,2' : 'none';
        
        let firstPoint = true;
        
        if (coordinateSystem === 'cartesian') {
            for (let t = range.min; t <= range.max; t += step) {
                const y = Utils.safeEvaluate(expression, independentVar, t);
                if (isFinite(y)) {
                    const screenX = worldToScreenX(t, viewport, width);
                    const screenY = worldToScreenY(y, viewport, height);
                    
                    if (firstPoint) {
                        pathData += `M ${screenX} ${screenY}`;
                        firstPoint = false;
                    } else {
                        pathData += ` L ${screenX} ${screenY}`;
                    }
                } else {
                    firstPoint = true;
                }
            }
        } else {
            for (let theta = range.min; theta <= range.max; theta += step) {
                const r = Utils.safeEvaluate(expression, independentVar, theta);
                if (isFinite(r) && r >= 0) {
                    const centerX = width / 2;
                    const centerY = height / 2;
                    const scale = Math.min(width, height) / 2 / (viewport.xMax || 10);
                    
                    const x = centerX + r * scale * Math.cos(theta);
                    const y = centerY - r * scale * Math.sin(theta);
                    
                    if (firstPoint) {
                        pathData += `M ${x} ${y}`;
                        firstPoint = false;
                    } else {
                        pathData += ` L ${x} ${y}`;
                    }
                } else {
                    firstPoint = true;
                }
            }
        }
        
        return `<path d="${pathData}" fill="none" stroke="${color}" stroke-width="${lineWidth || 2}" stroke-dasharray="${dashArray}" stroke-linecap="round"/>`;
    }

    function drawScatterSVG(points, viewport, width, height, coordinateSystem) {
        let svg = '';
        const color = '#f59e0b';
        
        if (coordinateSystem === 'cartesian') {
            points.forEach(p => {
                const screenX = worldToScreenX(p.x, viewport, width);
                const screenY = worldToScreenY(p.y, viewport, height);
                svg += `<circle cx="${screenX}" cy="${screenY}" r="4" fill="${color}" opacity="0.8"/>`;
            });
        }
        
        return svg;
    }

    function drawFitCurveSVG(fitCurve, viewport, width, height) {
        let pathData = '';
        let firstPoint = true;
        
        for (let x = viewport.xMin; x <= viewport.xMax; x += (viewport.xMax - viewport.xMin) / 500) {
            const y = fitCurve.predict(x);
            if (isFinite(y)) {
                const screenX = worldToScreenX(x, viewport, width);
                const screenY = worldToScreenY(y, viewport, height);
                
                if (firstPoint) {
                    pathData += `M ${screenX} ${screenY}`;
                    firstPoint = false;
                } else {
                    pathData += ` L ${screenX} ${screenY}`;
                }
            }
        }
        
        return `<path d="${pathData}" fill="none" stroke="#10b981" stroke-width="2" stroke-dasharray="6,3"/>`;
    }

    function calculateGridStep(range) {
        const rawStep = range / 10;
        const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
        const normalized = rawStep / magnitude;
        
        if (normalized <= 1) return magnitude;
        if (normalized <= 2) return 2 * magnitude;
        if (normalized <= 5) return 5 * magnitude;
        return 10 * magnitude;
    }

    function worldToScreenX(x, viewport, width) {
        return ((x - viewport.xMin) / (viewport.xMax - viewport.xMin)) * width;
    }

    function worldToScreenY(y, viewport, height) {
        return height - ((y - viewport.yMin) / (viewport.yMax - viewport.yMin)) * height;
    }

    function exportLatex(latex, filename = 'formula.tex') {
        Utils.downloadFile(latex, filename, 'text/plain');
    }

    return {
        exportPNG,
        exportSVG,
        exportLatex
    };
})();
