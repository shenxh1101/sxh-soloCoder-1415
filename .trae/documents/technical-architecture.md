## 1. 架构设计

### 整体架构图

```mermaid
graph TB
    subgraph "前端应用 (纯HTML/CSS/JS)"
        UI["UI层 (HTML/CSS)"]
        FormulaEditor["公式编辑器模块"]
        PlotRenderer["绘图渲染模块"]
        DataFitting["数据拟合模块"]
        ExportModule["导出模块"]
        StorageModule["存储模块"]
        Utils["工具函数库"]
    end
    
    subgraph "第三方库 (CDN加载)"
        KaTeX["KaTeX (LaTeX渲染)"]
        Lucide["Lucide Icons (图标)"]
    end
    
    subgraph "浏览器API"
        Canvas["Canvas 2D API"]
        LS["localStorage"]
        FileAPI["File API"]
    end
    
    UI --> FormulaEditor
    UI --> PlotRenderer
    UI --> DataFitting
    UI --> ExportModule
    UI --> StorageModule
    
    FormulaEditor --> KaTeX
    FormulaEditor --> Utils
    
    PlotRenderer --> Canvas
    PlotRenderer --> Utils
    
    DataFitting --> Utils
    
    ExportModule --> Canvas
    
    StorageModule --> LS
    
    UI --> Lucide
```

## 2. 技术描述

- **前端技术栈**：纯HTML5 + CSS3 + 原生JavaScript (ES6+)
- **公式渲染**：KaTeX v0.16 (CDN加载，轻量级LaTeX渲染库)
- **绘图引擎**：HTML5 Canvas 2D API
- **图标库**：Lucide Icons (CDN加载，SVG图标)
- **字体**：Google Fonts (JetBrains Mono + Inter)
- **构建工具**：无构建流程，纯静态文件
- **后端**：无后端，纯前端应用
- **数据存储**：浏览器 localStorage

### 选择纯原生JS的原因
1. 用户明确要求基于HTML、CSS和原生JavaScript
2. 应用复杂度适中，无需框架开销
3. 加载速度快，无需打包构建
4. 易于部署和维护

## 3. 文件结构

```
project-root/
├── index.html              # 主页面
├── css/
│   ├── style.css           # 主样式文件
│   └── components.css      # 组件样式
├── js/
│   ├── main.js             # 入口文件
│   ├── formula-editor.js   # 公式编辑器模块
│   ├── plot-canvas.js      # 绘图画布模块
│   ├── data-fitting.js     # 数据拟合模块
│   ├── export.js           # 导出模块
│   ├── storage.js          # 存储模块
│   └── utils.js            # 工具函数
└── assets/
    └── (静态资源目录，预留)
```

### 模块职责说明

| 模块 | 文件名 | 职责 |
|-----|-------|------|
| 公式编辑器 | formula-editor.js | 管理公式构建状态、算子按钮处理、LaTeX生成、KaTeX渲染 |
| 绘图画布 | plot-canvas.js | Canvas初始化、坐标系管理、曲线绘制、网格坐标轴、缩放平移 |
| 数据拟合 | data-fitting.js | CSV解析、散点数据管理、多项式回归算法、R²计算 |
| 导出模块 | export.js | SVG生成、PNG导出、文件下载 |
| 存储模块 | storage.js | localStorage读写、配置序列化/反序列化 |
| 工具函数 | utils.js | 数学计算辅助、DOM操作辅助、颜色处理等 |

## 4. 核心数据模型

### 4.1 公式对象模型

```javascript
// 公式节点 - 采用表达式树结构
const FormulaNode = {
  type: 'number' | 'variable' | 'operator' | 'function',
  value: string,      // 节点值或算子名称
  children: [],       // 子节点数组
  latex: string       // 缓存的LaTeX字符串
}

// 公式编辑器状态
const EditorState = {
  expression: [],     // 表达式token数组
  currentPosition: 0, // 当前光标位置
  history: [],        // 历史记录栈
  historyIndex: -1,   // 当前历史索引
  independentVar: 'x' // 自变量名称
}
```

### 4.2 曲线数据模型

```javascript
const Curve = {
  id: string,
  formula: string,      // LaTeX公式字符串
  expression: string,   // 可计算的JS表达式
  color: string,        // 曲线颜色
  lineStyle: 'solid' | 'dashed' | 'dotted',
  lineWidth: number,
  visible: boolean,
  independentVar: 'x' | 't' | 'theta',
  range: { min: number, max: number },
  step: number
}
```

### 4.3 绘图画布状态

```javascript
const PlotState = {
  coordinateSystem: 'cartesian' | 'polar',
  viewport: {
    xMin: number,
    xMax: number,
    yMin: number,
    yMax: number,
    scale: number,
    offsetX: number,
    offsetY: number
  },
  curves: Curve[],
  showGrid: boolean,
  showAxes: boolean,
  showKeyPoints: boolean,
  scatterData: [],      // 散点数据
  fitCurve: null        // 拟合曲线
}
```

### 4.4 整体应用状态

```javascript
const AppState = {
  editor: EditorState,
  plot: PlotState,
  fitting: {
    degree: 2,
    rSquared: 0,
    coefficients: []
  }
}
```

## 5. 核心算法

### 5.1 公式求值
使用 `new Function()` 动态生成计算函数，支持基本数学函数（sin, cos, tan, log, sqrt, pow, abs等）。

### 5.2 多项式回归
使用最小二乘法求解正规方程：
- 构造范德蒙德矩阵
- 求解线性方程组得到系数
- 计算R²决定系数

### 5.3 坐标变换
- 世界坐标 → 屏幕坐标：考虑缩放、平移
- 屏幕坐标 → 世界坐标：反向变换

## 6. API 定义（模块接口）

### 6.1 公式编辑器模块
```javascript
// 插入算子
insertOperator(type, value)

// 插入数字/变量
insertToken(token)

// 删除最后一个元素
backspace()

// 清空公式
clear()

// 撤销
undo()

// 重做
redo()

// 获取LaTeX字符串
getLatex()

// 获取可计算表达式
getExpression()

// 设置自变量
setIndependentVar(varName)

// 渲染预览
renderPreview(container)
```

### 6.2 绘图画布模块
```javascript
// 初始化画布
init(canvasElement)

// 添加曲线
addCurve(curveConfig)

// 移除曲线
removeCurve(curveId)

// 更新曲线
updateCurve(curveId, config)

// 设置坐标系
setCoordinateSystem(type)

// 缩放
zoom(factor, centerX, centerY)

// 平移
pan(dx, dy)

// 重置视图
resetView()

// 重绘
redraw()

// 散点图
setScatterData(points)

// 拟合曲线
setFitCurve(data)
```

### 6.3 导出模块
```javascript
// 导出PNG
exportPNG(canvas, filename)

// 导出SVG
exportSVG(plotState, filename)

// 导出公式LaTeX
exportLatex(formula, filename)
```

### 6.4 存储模块
```javascript
// 保存状态
saveState(state, key)

// 加载状态
loadState(key)

// 列出保存项
listSaves()

// 删除保存项
deleteSave(key)

// 导出JSON文件
exportJSON(state, filename)

// 导入JSON文件
importJSON(file)
```

## 7. 性能与兼容性

### 性能考虑
- Canvas绘图使用requestAnimationFrame优化
- 曲线路径计算缓存，避免重复计算
- 公式渲染防抖，避免频繁重绘
- 大数据量散点图使用简化绘制

### 浏览器兼容性
- 支持Chrome 90+、Firefox 88+、Safari 14+、Edge 90+
- 使用polyfill兼容较旧浏览器（可选）
- Canvas 2D API 广泛支持
