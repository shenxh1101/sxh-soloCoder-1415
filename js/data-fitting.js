const DataFitting = (function() {
    let state = {
        scatterData: [],
        fitResult: null,
        degree: 2
    };

    function loadCSV(file) {
        return Utils.readFile(file).then(text => {
            const points = Utils.parseCSVNumbers(text);
            state.scatterData = points;
            state.fitResult = null;
            return points;
        });
    }

    function setData(points) {
        state.scatterData = [...points];
        state.fitResult = null;
    }

    function getData() {
        return [...state.scatterData];
    }

    function setDegree(degree) {
        state.degree = Math.max(1, Math.min(5, degree));
    }

    function getDegree() {
        return state.degree;
    }

    function fit(degree) {
        if (degree !== undefined) {
            setDegree(degree);
        }
        
        if (state.scatterData.length < state.degree + 1) {
            throw new Error(`至少需要 ${state.degree + 1} 个数据点才能进行 ${state.degree} 次多项式拟合`);
        }
        
        const result = Utils.polynomialRegression(state.scatterData, state.degree);
        state.fitResult = result;
        return result;
    }

    function getFitResult() {
        return state.fitResult;
    }

    function getFitFormula() {
        if (!state.fitResult) return '';
        return Utils.formatPolynomialFormula(state.fitResult.coefficients, 'x');
    }

    function getFitLatex() {
        if (!state.fitResult) return '';
        return Utils.formatPolynomialLatex(state.fitResult.coefficients, 'x');
    }

    function getRSquared() {
        if (!state.fitResult) return 0;
        return state.fitResult.rSquared;
    }

    function clear() {
        state.scatterData = [];
        state.fitResult = null;
    }

    function getState() {
        return {
            scatterData: [...state.scatterData],
            degree: state.degree,
            fitResult: state.fitResult ? {
                coefficients: [...state.fitResult.coefficients],
                rSquared: state.fitResult.rSquared,
                degree: state.fitResult.degree
            } : null
        };
    }

    function setState(savedState) {
        if (savedState.scatterData) {
            state.scatterData = [...savedState.scatterData];
        }
        if (savedState.degree) {
            state.degree = savedState.degree;
        }
        if (savedState.fitResult) {
            state.fitResult = {
                coefficients: [...savedState.fitResult.coefficients],
                rSquared: savedState.fitResult.rSquared,
                degree: savedState.fitResult.degree,
                predict: function(x) {
                    let result = 0;
                    for (let i = 0; i < this.coefficients.length; i++) {
                        result += this.coefficients[i] * Math.pow(x, i);
                    }
                    return result;
                }.bind({ coefficients: savedState.fitResult.coefficients })
            };
        }
    }

    function hasData() {
        return state.scatterData.length > 0;
    }

    function hasFit() {
        return state.fitResult !== null;
    }

    function generateSampleData(type = 'quadratic') {
        const points = [];
        const n = 20;
        
        switch (type) {
            case 'linear':
                for (let i = 0; i < n; i++) {
                    const x = (i / (n - 1)) * 10 - 5;
                    const y = 2 * x + 3 + (Math.random() - 0.5) * 2;
                    points.push({ x, y });
                }
                break;
            case 'quadratic':
                for (let i = 0; i < n; i++) {
                    const x = (i / (n - 1)) * 10 - 5;
                    const y = 0.5 * x * x - x + 2 + (Math.random() - 0.5) * 3;
                    points.push({ x, y });
                }
                break;
            case 'cubic':
                for (let i = 0; i < n; i++) {
                    const x = (i / (n - 1)) * 6 - 3;
                    const y = 0.3 * x * x * x - x + 1 + (Math.random() - 0.5) * 1;
                    points.push({ x, y });
                }
                break;
            default:
                for (let i = 0; i < n; i++) {
                    const x = (i / (n - 1)) * 10 - 5;
                    const y = Math.sin(x) + (Math.random() - 0.5) * 0.3;
                    points.push({ x, y });
                }
        }
        
        state.scatterData = points;
        state.fitResult = null;
        return points;
    }

    return {
        loadCSV,
        setData,
        getData,
        setDegree,
        getDegree,
        fit,
        getFitResult,
        getFitFormula,
        getFitLatex,
        getRSquared,
        clear,
        getState,
        setState,
        hasData,
        hasFit,
        generateSampleData
    };
})();
