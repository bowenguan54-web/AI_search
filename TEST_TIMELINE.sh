#!/bin/bash
# 时间线浏览功能 - 快速测试脚本

echo "================================================"
echo "时间线浏览功能 - 快速测试指南"
echo "================================================"
echo ""

# 检查文件是否存在
echo "1. 检查文件是否存在..."
echo ""

files=(
    "frontend/src/components/TimelineViewer.vue"
    "frontend/src/utils/timeline.ts"
    "TIMELINE_GUIDE.md"
    "TIMELINE_IMPLEMENTATION_REPORT.md"
)

for file in "${files[@]}"; do
    if [ -f "$file" ]; then
        echo "✓ $file"
    else
        echo "✗ $file (缺失)"
    fi
done

echo ""
echo "2. 验证 BrowseSearch.vue 集成..."
echo ""

if grep -q "TimelineViewer" frontend/src/views/BrowseSearch.vue; then
    echo "✓ TimelineViewer 已导入"
else
    echo "✗ TimelineViewer 未导入"
fi

if grep -q "browseMode" frontend/src/views/BrowseSearch.vue; then
    echo "✓ browseMode 状态已添加"
else
    echo "✗ browseMode 状态未添加"
fi

echo ""
echo "3. 文件大小统计..."
echo ""

wc -l frontend/src/components/TimelineViewer.vue frontend/src/utils/timeline.ts

echo ""
echo "4. 后续步骤..."
echo ""
echo "步骤1: 启动开发服务器"
echo "  npm run dev"
echo ""
echo "步骤2: 打开浏览器"
echo "  http://localhost:5173/browse-search"
echo ""
echo "步骤3: 测试时间线功能"
echo "  - 点击'时间线浏览'按钮切换模式"
echo "  - 尝试不同的时间粒度（年、月、周、日）"
echo "  - 拖拽时间范围选择器"
echo "  - 点击柱子和事件进行交互"
echo ""
echo "步骤4: 验证控制台"
echo "  - 查看是否有错误信息"
echo "  - 验证事件是否正确触发"
echo ""
echo "================================================"
echo "测试完成"
echo "================================================"
