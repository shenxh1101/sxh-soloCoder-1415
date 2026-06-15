const Utils = (function() {
    function clamp(value, min, max) {
        return Math.min(Math.max(value, min), max);
    }

    function lerp(a, b, t) {
        return a + (b - a) * t;
    }

    function formatNumber(num, decimals = 2) {
        if (Math.abs(num) >= 1000 || Math.abs(num) < 0.001) {
            return num.toExponential(decimals);
        }
        return num.toFixed(decimals);
    }

    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
    }

    function debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    function downloadFile(content, filename, type) {
        const blob = new Blob([content], { type: type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    function readFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = reject;
            reader.readAsText(file);
        });
    }

    function parseCSV(text) {
        const lines = text.trim().split('\n');
        const headers = lines[0].split(',').map(h => h.trim());
        
        const data = [];
        for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(',').map(v => parseFloat(v.trim()));
            const row = {};
            headers.forEach((h, idx) => {
                row[h] = values[idx];
            });
            data.push(row);
        }
        
        return { headers, data };
    }

    function parseCSVNumbers(text) {
        const lines = text.trim().split('\n');
        const points = [];
        
        for (let line of lines) {
            line = line.trim();
            if (!line) continue;
            
            const parts = line.split(/[,\t\s]+/);
            if (parts.length >= 2) {
                const x = parseFloat(parts[0]);
                const y = parseFloat(parts[1]);
                if (!isNaN(x) && !isNaN(y)) {
                    points.push({ x, y });
                }
            }
        }
        
        return points;
    }

    function matrixMultiply(a, b) {
        const result = [];
        const rowsA = a.length;
        const colsA = a[0].length;
        const colsB = b[0].length;
        
        for (let i = 0; i < rowsA; i++) {
            result[i] = [];
            for (let j = 0; j < colsB; j++) {
                let sum = 0;
                for (let k = 0; k < colsA; k++) {
                    sum += a[i][k] * b[k][j];
                }
                result[i][j] = sum;
            }
        }
        
        return result;
    }

    function matrixTranspose(matrix) {
        const result = [];
        const rows = matrix.length;
        const cols = matrix[0].length;
        
        for (let j = 0; j < cols; j++) {
            result[j] = [];
            for (let i = 0; i < rows; i++) {
                result[j][i] = matrix[i][j];
            }
        }
        
        return result;
    }

    function solveLinearSystem(A, b) {
        const n = A.length;
        const augmented = [];
        
        for (let i = 0; i < n; i++) {
            augmented[i] = [...A[i], b[i]];
        }
        
        for (let i = 0; i < n; i++) {
            let maxRow = i;
            for (let k = i + 1; k < n; k++) {
                if (Math.abs(augmented[k][i]) > Math.abs(augmented[maxRow][i])) {
                    maxRow = k;
                }
            }
            [augmented[i], augmented[maxRow]] = [augmented[maxRow], augmented[i]];
            
            if (Math.abs(augmented[i][i]) < 1e-10) {
                return null;
            }
            
            for (let k = i + 1; k < n; k++) {
                const factor = augmented[k][i] / augmented[i][i];
                for (let j = i; j <= n; j++) {
                    augmented[k][j] -= factor * augmented[i][j];
                }
            }
        }
        
        const x = new Array(n);
        for (let i = n - 1; i >= 0; i--) {
            x[i] = augmented[i][n] / augmented[i][i];
            for (let k = 0; k < i; k++) {
                augmented[k][n] -= augmented[k][i] * x[i];
            }
        }
        
        return x;
    }

    function polynomialRegression(points, degree) {
        const n = points.length;
        const m = degree + 1;
        
        const X = [];
        const y = [];
        
        for (let i = 0; i < n; i++) {
            X[i] = [];
            for (let j = 0; j < m; j++) {
                X[i][j] = Math.pow(points[i].x, j);
            }
            y[i] = points[i].y;
        }
        
        const Xt = matrixTranspose(X);
        const XtX = matrixMultiply(Xt, X);
        const Xty = matrixMultiply(Xt, y.map(v => [v])).map(row => row[0]);
        
        const coefficients = solveLinearSystem(XtX, Xty);
        
        if (!coefficients) return null;
        
        const predict = (x) => {
            let result = 0;
            for (let i = 0; i < coefficients.length; i++) {
                result += coefficients[i] * Math.pow(x, i);
            }
            return result;
        };
        
        let yMean = 0;
        for (let p of points) yMean += p.y;
        yMean /= n;
        
        let ssTotal = 0;
        let ssResidual = 0;
        for (let p of points) {
            ssTotal += Math.pow(p.y - yMean, 2);
            ssResidual += Math.pow(p.y - predict(p.x), 2);
        }
        
        const rSquared = 1 - (ssResidual / ssTotal);
        
        return {
            coefficients,
            predict,
            rSquared,
            degree
        };
    }

    function formatPolynomialFormula(coefficients, variable = 'x') {
        const terms = [];
        const deg = coefficients.length - 1;
        
        for (let i = deg; i >= 0; i--) {
            const coef = coefficients[i];
            if (Math.abs(coef) < 1e-10) continue;
            
            let term = '';
            const absCoef = Math.abs(coef);
            
            if (i === 0) {
                term = formatNumber(absCoef, 4);
            } else if (i === 1) {
                if (absCoef === 1) {
                    term = variable;
                } else {
                    term = formatNumber(absCoef, 4) + variable;
                }
            } else {
                if (absCoef === 1) {
                    term = variable + '^' + i;
                } else {
                    term = formatNumber(absCoef, 4) + variable + '^' + i;
                }
            }
            
            if (terms.length === 0) {
                if (coef < 0) term = '-' + term;
            } else {
                term = (coef > 0 ? ' + ' : ' - ') + term;
            }
            
            terms.push(term);
        }
        
        if (terms.length === 0) return 'y = 0';
        return 'y = ' + terms.join('');
    }

    function formatPolynomialLatex(coefficients, variable = 'x') {
        const terms = [];
        const deg = coefficients.length - 1;
        
        for (let i = deg; i >= 0; i--) {
            const coef = coefficients[i];
            if (Math.abs(coef) < 1e-10) continue;
            
            let term = '';
            const absCoef = Math.abs(coef);
            
            if (i === 0) {
                term = formatNumber(absCoef, 4);
            } else if (i === 1) {
                if (absCoef === 1) {
                    term = variable;
                } else {
                    term = formatNumber(absCoef, 4) + variable;
                }
            } else {
                if (absCoef === 1) {
                    term = variable + '^{' + i + '}';
                } else {
                    term = formatNumber(absCoef, 4) + variable + '^{' + i + '}';
                }
            }
            
            if (terms.length === 0) {
                if (coef < 0) term = '-' + term;
            } else {
                term = (coef > 0 ? ' + ' : ' - ') + term;
            }
            
            terms.push(term);
        }
        
        if (terms.length === 0) return 'y = 0';
        return 'y = ' + terms.join('');
    }

    function safeEvaluate(expression, variable, value) {
        try {
            const mathFunctions = {
                sin: Math.sin,
                cos: Math.cos,
                tan: Math.tan,
                asin: Math.asin,
                acos: Math.acos,
                atan: Math.atan,
                sinh: Math.sinh,
                cosh: Math.cosh,
                tanh: Math.tanh,
                sqrt: Math.sqrt,
                log: Math.log10,
                ln: Math.log,
                log10: Math.log10,
                log2: Math.log2,
                abs: Math.abs,
                exp: Math.exp,
                pow: Math.pow,
                floor: Math.floor,
                ceil: Math.ceil,
                round: Math.round,
                sign: Math.sign,
                PI: Math.PI,
                E: Math.E,
                pi: Math.PI,
                e: Math.E
            };
            
            let expr = expression
                .replace(/\^/g, '**')
                .replace(/π/g, 'pi')
                .replace(/θ/g, 'theta');
            
            const func = new Function(
                ...Object.keys(mathFunctions),
                variable,
                'return ' + expr
            );
            
            return func(...Object.values(mathFunctions), value);
        } catch (e) {
            return NaN;
        }
    }

    function hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : null;
    }

    function rgbToHex(r, g, b) {
        return '#' + [r, g, b].map(x => {
            const hex = Math.round(x).toString(16);
            return hex.length === 1 ? '0' + hex : hex;
        }).join('');
    }

    return {
        clamp,
        lerp,
        formatNumber,
        generateId,
        debounce,
        downloadFile,
        readFile,
        parseCSV,
        parseCSVNumbers,
        matrixMultiply,
        matrixTranspose,
        solveLinearSystem,
        polynomialRegression,
        formatPolynomialFormula,
        formatPolynomialLatex,
        safeEvaluate,
        hexToRgb,
        rgbToHex
    };
})();
