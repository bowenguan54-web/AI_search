#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
AISearch系统 - 需求规格说明书生成脚本
根据项目结构和功能分析，生成完整的需求规约
"""

from docx import Document
from docx.shared import Pt, RGBColor, Inches, Cm
from docx.enum.text import WD_PARAGRAPH_ALIGNMENT, WD_LINE_SPACING
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
import datetime

def add_heading(doc, text, level=1):
    """添加标题"""
    heading = doc.add_heading(text, level=level)
    heading_format = heading.paragraph_format
    heading_format.space_before = Pt(12)
    heading_format.space_after = Pt(6)
    return heading

def add_table_row(table, cells_data, is_header=False):
    """添加表格行"""
    row = table.add_row()
    for i, cell_text in enumerate(cells_data):
        cell = row.cells[i]
        cell.text = cell_text
        if is_header:
            # 设置表头样式
            for paragraph in cell.paragraphs:
                for run in paragraph.runs:
                    run.bold = True
                    run.font.color.rgb = RGBColor(255, 255, 255)
            # 设置表头背景色
            shading_elm = OxmlElement('w:shd')
            shading_elm.set(qn('w:fill'), '4472C4')
            cell._element.get_or_add_tcPr().append(shading_elm)
    return row

def create_requirements_doc():
    """创建需求规格说明书"""
    doc = Document()
    
    # ===== 1. 文档信息页 =====
    title = doc.add_heading('AISearch 智能信息检索系统', level=1)
    title.alignment = WD_PARAGRAPH_ALIGNMENT.CENTER
    
    subtitle = doc.add_paragraph('软件需求规格说明书(SRS)')
    subtitle.alignment = WD_PARAGRAPH_ALIGNMENT.CENTER
    subtitle_format = subtitle.runs[0]
    subtitle_format.font.size = Pt(14)
    subtitle_format.bold = True
    
    # 文档信息表
    doc.add_paragraph()
    info_table = doc.add_table(rows=6, cols=2)
    info_table.style = 'Light Grid Accent 1'
    
    info_data = [
        ('文档名称', 'AISearch系统软件需求规格说明书'),
        ('项目名称', '智能信息检索系统(AISearch)'),
        ('版本号', 'v1.0'),
        ('编制日期', datetime.datetime.now().strftime('%Y年%m月%d日')),
        ('编制部门', '系统架构部'),
        ('审核状态', '草案')
    ]
    
    for i, (key, value) in enumerate(info_data):
        info_table.rows[i].cells[0].text = key
        info_table.rows[i].cells[1].text = value
        info_table.rows[i].cells[0].paragraphs[0].runs[0].bold = True
    
    doc.add_page_break()
    
    # ===== 2. 修订记录 =====
    add_heading(doc, '修订记录', level=1)
    rev_table = doc.add_table(rows=1, cols=5)
    rev_table.style = 'Light Grid Accent 1'
    add_table_row(rev_table, ['版本号', '修订日期', '修订人', '修订内容', '审核人'], is_header=True)
    rev_table.add_row().cells[0].text = 'v1.0'
    rev_table.rows[1].cells[1].text = datetime.datetime.now().strftime('%Y-%m-%d')
    rev_table.rows[1].cells[2].text = '需求分析小组'
    rev_table.rows[1].cells[3].text = '初版编制'
    rev_table.rows[1].cells[4].text = '项目经理'
    
    doc.add_page_break()
    
    # ===== 3. 目录 =====
    add_heading(doc, '目录', level=1)
    toc_items = [
        '1. 概述',
        '  1.1 系统标识',
        '  1.2 系统概述',
        '  1.3 文档概述',
        '2. 引用文档',
        '3. 术语与定义',
        '4. 工程需求',
        '  4.1 CSCI外部接口需求',
        '  4.2 CSCI功能需求',
        '    4.2.1 参与者和主类列表',
        '    4.2.2 用例规约',
        '  4.3 CSCI性能需求',
        '  4.4 系统特性',
        '5. 补充性需求',
    ]
    for item in toc_items:
        doc.add_paragraph(item, style='List Bullet')
    
    doc.add_page_break()
    
    # ===== 4. 概述 =====
    add_heading(doc, '1. 概述', level=1)
    
    add_heading(doc, '1.1 系统标识', level=2)
    doc.add_paragraph(
        '系统名称：AISearch 智能信息检索系统\n'
        '系统简称：AISearch\n'
        '系统代码：AISEARCH_v1.0'
    )
    
    add_heading(doc, '1.2 系统概述', level=2)
    doc.add_paragraph(
        'AISearch是一个集多种搜索模式于一身的智能信息检索系统。系统支持统一搜索、常规检索、AI对话检索、'
        '浏览检索、日志搜索等多种检索方式，为用户提供高效便捷的信息获取体验。系统采用Vue 3前端框架和Node.js后端技术栈，'
        '支持海量数据的快速检索和多维度的查询分析。'
    )
    
    add_heading(doc, '1.3 文档概述', level=2)
    doc.add_paragraph(
        '本文档是AISearch系统的软件需求规格说明书，详细阐述了系统的功能需求、性能需求、外部接口需求和其他特性。'
        '文档主要包括系统参与者及其主要职责、系统功能的用例规约、系统性能指标等内容。'
    )
    
    doc.add_page_break()
    
    # ===== 5. 引用文档 =====
    add_heading(doc, '2. 引用文档', level=1)
    ref_table = doc.add_table(rows=1, cols=2)
    ref_table.style = 'Light Grid Accent 1'
    add_table_row(ref_table, ['标准/文档', '说明'], is_header=True)
    
    refs = [
        ('IEEE Std 830-1998', '软件需求规格说明建议标准'),
        ('GB/T 12505-2008', '计算机软件测试文档编制规范'),
        ('项目技术规格书', 'AISearch技术架构设计文档'),
    ]
    for std, desc in refs:
        ref_table.add_row().cells[0].text = std
        ref_table.rows[-1].cells[1].text = desc
    
    doc.add_page_break()
    
    # ===== 6. 术语与定义 =====
    add_heading(doc, '3. 术语与定义', level=1)
    term_table = doc.add_table(rows=1, cols=2)
    term_table.style = 'Light Grid Accent 1'
    add_table_row(term_table, ['术语', '定义'], is_header=True)
    
    terms = [
        ('CSCI', '计算机软件配置项，本文中特指AISearch系统'),
        ('用例', '为实现特定业务功能，参与者与系统之间的交互'),
        ('前置条件', '用例执行前系统必须满足的条件'),
        ('后置条件', '用例执行后系统应该满足的条件'),
        ('主事件流', '用例的基本业务流程'),
        ('可选事件流', '针对主事件流的分支和异常处理'),
        ('参与者', '与系统交互并从系统中获得价值的外部实体'),
        ('全文检索', '对文本内容进行逐字匹配的检索方式'),
        ('语义检索', '基于语义理解的智能检索方式'),
        ('时间线浏览', '按照时间维度展示和浏览数据的方式'),
    ]
    for term, definition in terms:
        term_table.add_row().cells[0].text = term
        term_table.rows[-1].cells[1].text = definition
    
    doc.add_page_break()
    
    # ===== 7. 工程需求 =====
    add_heading(doc, '4. 工程需求', level=1)
    
    add_heading(doc, '4.1 CSCI外部接口需求', level=2)
    add_heading(doc, '4.1.1 用户界面(UI)需求', level=3)
    doc.add_paragraph(
        '系统采用现代化的Web应用程序界面，主要特性包括：\n'
        '• 响应式设计，支持桌面和平板设备\n'
        '• 清晰的导航结构，便于用户快速定位功能\n'
        '• 实时搜索建议和自动完成功能\n'
        '• 多模式搜索切换\n'
        '• 搜索结果的多维度展示'
    )
    
    add_heading(doc, '4.1.2 硬件接口', level=3)
    doc.add_paragraph(
        '系统不对特定硬件有要求，支持以下硬件配置：\n'
        '• CPU: Intel/AMD 2核以上\n'
        '• 内存: 4GB以上\n'
        '• 存储: 10GB以上可用空间\n'
        '• 网络: 100Mbps以上网络连接'
    )
    
    add_heading(doc, '4.1.3 软件接口', level=3)
    doc.add_paragraph(
        '系统支持以下软件接口：\n'
        '• 浏览器: Chrome 90+, Firefox 88+, Safari 14+\n'
        '• 后端API: RESTful接口，返回JSON格式数据\n'
        '• 数据库: 支持关系型数据库（MySQL、PostgreSQL等）'
    )
    
    add_heading(doc, '4.1.4 通信接口', level=3)
    doc.add_paragraph(
        '系统基于HTTP/HTTPS协议进行前后端通信，提供以下接口：\n'
        '• 搜索接口：POST /api/search\n'
        '• 日志查询接口：GET /api/logs\n'
        '• 文档预览接口：GET /api/doc/{id}\n'
        '• 对话接口：POST /api/chat\n'
        '• 导出接口：POST /api/export'
    )
    
    doc.add_page_break()
    
    # ===== 8. 功能需求 - 参与者和主类列表 =====
    add_heading(doc, '4.2 CSCI功能需求', level=2)
    add_heading(doc, '4.2.1 参与者和主类列表', level=3)
    
    add_heading(doc, '4.2.1.1 参与者列表', level=4)
    actor_table = doc.add_table(rows=1, cols=3)
    actor_table.style = 'Light Grid Accent 1'
    add_table_row(actor_table, ['参与者名称', '参与者类型', '参与者描述'], is_header=True)
    
    actors = [
        ('普通用户', '人员', '使用系统进行信息检索和查询的普通操作员'),
        ('系统管理员', '人员', '负责系统配置、用户管理、数据维护的管理员'),
        ('超级管理员', '人员', '具有系统最高权限的管理员，可进行系统级设置'),
        ('外部系统', '系统', '与AISearch进行数据交换的外部应用系统'),
    ]
    for name, ptype, desc in actors:
        actor_table.add_row().cells[0].text = name
        actor_table.rows[-1].cells[1].text = ptype
        actor_table.rows[-1].cells[2].text = desc
    
    add_heading(doc, '4.2.1.2 主要类清单', level=4)
    doc.add_paragraph('系统的主要类（组件/模块）包括：')
    
    class_table = doc.add_table(rows=1, cols=4)
    class_table.style = 'Light Grid Accent 1'
    add_table_row(class_table, ['类/组件名称', '类型', '所在位置', '主要职责'], is_header=True)
    
    classes = [
        ('UnifiedSearch', '视图组件', 'src/views/UnifiedSearch.vue', '提供统一搜索入口，支持多种搜索模式的快速切换'),
        ('RegularSearch', '视图组件', 'src/views/RegularSearch.vue', '实现常规检索功能，支持精确/模糊/通配符/布尔逻辑检索'),
        ('AIChat', '视图组件', 'src/views/AIChat.vue', '提供AI对话检索功能，支持多轮对话和上下文感知'),
        ('BrowseSearch', '视图组件', 'src/views/BrowseSearch.vue', '实现浏览检索功能，支持目录和时间线两种浏览模式'),
        ('TimelineViewer', '组件', 'src/components/TimelineViewer.vue', '提供时间线可视化展示，支持多维度粒度切换'),
        ('SearchResults', '视图组件', 'src/views/SearchResults.vue', '展示检索结果列表，支持多维度排序和过滤'),
        ('DocPreview', '视图组件', 'src/views/DocPreview.vue', '提供文档预览功能，支持多种文件格式'),
        ('LogSearch', '视图组件', 'src/views/LogSearch.vue', '实现日志搜索功能，支持关键词和正则表达式检索'),
        ('QueryTrace', '视图组件', 'src/views/QueryTrace.vue', '追踪用户的查询过程和路径'),
        ('Monitor', '视图组件', 'src/views/Monitor.vue', '提供系统监控功能，实时显示系统状态'),
        ('AppLayout', '布局组件', 'src/components/layout/AppLayout.vue', '定义应用整体布局结构和导航'),
        ('timeline.ts', '工具库', 'src/utils/timeline.ts', '提供时间线相关的数据处理和工具函数'),
    ]
    
    for name, ctype, location, responsibility in classes:
        class_table.add_row().cells[0].text = name
        class_table.rows[-1].cells[1].text = ctype
        class_table.rows[-1].cells[2].text = location
        class_table.rows[-1].cells[3].text = responsibility
    
    doc.add_page_break()
    
    # ===== 9. 用例规约 =====
    add_heading(doc, '4.2.2 用例规约', level=3)
    
    use_cases = [
        {
            'name': 'UC-01',
            'title': '执行统一搜索',
            'func_name': '统一搜索功能',
            'actors': '普通用户',
            'description': '用户通过统一搜索界面输入检索条件，系统对多个数据源进行搜索并返回结果',
            'preconditions': '用户已登录系统；系统数据库正常连接',
            'postconditions': '搜索结果显示在结果列表中；搜索历史记录已保存',
            'main_flow': [
                '1. 用户访问"统一搜索"页面',
                '2. 系统显示搜索框、搜索模式选择、数据范围选择等控件',
                '3. 用户输入检索关键词',
                '4. 系统显示搜索建议和自动完成列表',
                '5. 用户选择搜索模式（全文/语义/语音等）',
                '6. 用户点击"搜索"按钮或按Enter键',
                '7. 系统提示"搜索中..."',
                '8. 系统返回搜索结果列表，包含文档、日志、图片等多种类型结果',
                '9. 系统显示结果统计信息（总数、分类统计等）',
            ],
            'alt_flow': [
                '3a. 如果用户输入为空，系统提示"请输入搜索关键词"',
                '3b. 如果系统检测到用户请求频繁，显示"请稍候再试"',
                '8a. 如果搜索无结果，系统显示"未找到相关结果，请修改搜索条件"',
                '8b. 如果搜索超时，系统显示"搜索超时，请重试或修改搜索条件"',
            ]
        },
        {
            'name': 'UC-02',
            'title': '执行常规检索',
            'func_name': '常规检索功能',
            'actors': '普通用户',
            'description': '用户配置多条件检索条件，进行精确或模糊检索，支持布尔逻辑运算',
            'preconditions': '用户已登录系统；系统数据库正常连接',
            'postconditions': '检索结果显示在结果列表中；检索条件已保存',
            'main_flow': [
                '1. 用户访问"常规检索"页面',
                '2. 系统显示左侧检索条件面板和右侧结果展示区',
                '3. 用户在检索关键词框输入关键词',
                '4. 用户选择匹配模式：精确匹配、模糊匹配、通配符、布尔逻辑',
                '5. 用户选择检索范围（全部/文档中心/操作日志/知识库等）',
                '6. 用户选择数据类型（文档/日志/图片/视频/结构化数据）',
                '7. 用户可选地配置日期范围、作者、来源等高级条件',
                '8. 用户点击"开始检索"按钮',
                '9. 系统执行检索并返回符合条件的结果列表',
                '10. 用户可点击"加载模板"按钮快速加载预定义的检索模板',
            ],
            'alt_flow': [
                '3a. 如果用户输入的关键词包含特殊字符，系统进行转义处理',
                '4a. 如果用户选择布尔逻辑模式，可使用AND、OR、NOT运算符',
                '9a. 如果匹配模式不支持当前数据类型，系统给出提示',
                '10a. 如果加载模板失败，系统显示"加载失败，请重试"',
            ]
        },
        {
            'name': 'UC-03',
            'title': '执行AI对话检索',
            'func_name': 'AI对话检索功能',
            'actors': '普通用户',
            'description': '用户与系统进行多轮对话，系统理解用户意图并提供智能检索结果',
            'preconditions': '用户已登录系统；AI检索引擎已启动；系统具有足够的内存和计算资源',
            'postconditions': '对话历史已保存；检索结果已返回；用户上下文已更新',
            'main_flow': [
                '1. 用户访问"智能对话检索"页面',
                '2. 系统显示对话历史列表（左侧）、新建对话按钮、对话主区',
                '3. 用户点击"新建"按钮创建新对话',
                '4. 系统为对话分配唯一ID并记录对话开始时间',
                '5. 用户在对话输入框输入自然语言问题',
                '6. 用户按Enter键发送问题',
                '7. 系统显示"AI思考中..."提示',
                '8. 系统解析用户意图，进行智能检索',
                '9. 系统返回对话回复和相关结果链接',
                '10. 用户可继续输入新问题继续对话',
                '11. 用户可点击结果链接查看详细内容',
                '12. 用户可选择其他对话或结束当前对话',
            ],
            'alt_flow': [
                '3a. 用户也可直接点击历史对话继续交互',
                '5a. 如果用户输入包含语音转文本，系统先进行语音识别',
                '8a. 如果AI服务不可用，系统降级为常规检索',
                '9a. 如果系统无法理解用户意图，显示"请重新表述您的问题"',
                '12a. 用户可清空当前对话内容',
            ]
        },
        {
            'name': 'UC-04',
            'title': '执行浏览检索',
            'func_name': '浏览检索功能',
            'actors': '普通用户',
            'description': '用户通过目录或时间线方式浏览系统中的信息资源',
            'preconditions': '用户已登录系统；目录数据已构建；时间线数据已生成',
            'postconditions': '浏览结果显示在界面上；浏览路径已记录',
            'main_flow': [
                '1. 用户访问"浏览检索"页面',
                '2. 系统显示浏览模式选择（目录浏览/时间线浏览）',
                '3. 用户选择"目录浏览"模式',
                '4. 系统展开显示目录树结构',
                '5. 用户可输入关键词过滤目录节点',
                '6. 用户点击目录节点展开下级内容',
                '7. 系统显示该节点下的所有文档/日志',
                '8. 用户可点击文档项查看详情',
                '9. 用户也可选择"时间线浏览"模式',
                '10. 系统显示时间线柱状图和时间粒度选择',
                '11. 用户选择时间粒度（年/月/周/日）',
                '12. 系统重新绘制对应粒度的时间线',
                '13. 用户可拖动范围选择滑块选择特定时间段',
                '14. 系统显示该时间段内的所有事件',
            ],
            'alt_flow': [
                '3a. 用户也可直接选择"时间线浏览"',
                '5a. 如果目录为空，系统显示"暂无数据"',
                '11a. 用户还可设置自定义时间范围',
                '13a. 如果用户点击具体时间点，显示该时间点的详细事件',
            ]
        },
        {
            'name': 'UC-05',
            'title': '执行日志搜索',
            'func_name': '日志搜索功能',
            'actors': '普通用户、系统管理员',
            'description': '用户通过多条件组合对系统日志进行搜索和过滤',
            'preconditions': '用户已登录系统；日志数据已收集到数据库；日志查询服务可用',
            'postconditions': '搜索结果显示在表格中；日志数据已导出（可选）',
            'main_flow': [
                '1. 用户访问"日志搜索"页面',
                '2. 系统显示日志类型标签（错误/告警/访问/操作等）',
                '3. 用户点击选择日志类型标签',
                '4. 系统显示该类型对应的日志搜索条件',
                '5. 用户设置时间范围（开始时间、结束时间）',
                '6. 用户输入关键词',
                '7. 用户输入正则表达式（可选）',
                '8. 用户勾选日志级别（INFO/WARN/ERROR/DEBUG）',
                '9. 用户点击"检索"按钮',
                '10. 系统返回匹配的日志记录列表',
                '11. 系统显示结果统计（总数、各级别分布）',
                '12. 用户可点击日志行查看完整内容',
                '13. 用户可点击"导出"按钮导出搜索结果',
            ],
            'alt_flow': [
                '7a. 如果正则表达式格式错误，系统显示"正则无效"',
                '10a. 如果搜索无结果，显示"未找到匹配的日志"',
                '12a. 用户可在详情面板中执行高级查询',
                '13a. 可导出为CSV、Excel、JSON等格式',
            ]
        },
        {
            'name': 'UC-06',
            'title': '查看文档预览',
            'func_name': '文档预览功能',
            'actors': '普通用户',
            'description': '用户查看系统中的文档内容，支持多种文件格式预览',
            'preconditions': '用户已登录系统；文档文件存在；预览服务可用',
            'postconditions': '文档内容显示在预览区；浏览记录已保存',
            'main_flow': [
                '1. 用户在搜索结果或浏览列表中点击文档项',
                '2. 系统跳转到文档预览页面',
                '3. 系统识别文件类型（PDF/Word/Excel/TXT/图片等）',
                '4. 系统调用对应的预览服务渲染文档',
                '5. 用户在预览区查看文档内容',
                '6. 系统显示文档元数据（标题、作者、创建时间、大小等）',
                '7. 用户可进行缩放、旋转、全屏等操作',
                '8. 用户可下载文档',
                '9. 用户可返回到上一页面',
            ],
            'alt_flow': [
                '4a. 如果预览服务不支持该文件格式，提示用户下载查看',
                '7a. 对于PDF文件，支持页码跳转和搜索',
                '7b. 对于图片文件，支持缩放和旋转',
                '8a. 用户可选择下载到本地或在线查看',
            ]
        },
        {
            'name': 'UC-07',
            'title': '管理检索模板',
            'func_name': '模板管理功能',
            'actors': '普通用户、系统管理员',
            'description': '用户创建、保存、加载检索模板，提高检索效率',
            'preconditions': '用户已登录系统；模板存储服务可用',
            'postconditions': '模板已保存或删除；模板列表已更新',
            'main_flow': [
                '1. 用户访问"模板"页面',
                '2. 系统显示已保存的模板列表',
                '3. 用户可创建新模板：点击"新建模板"按钮',
                '4. 系统打开模板编辑对话框',
                '5. 用户设置模板名称和检索条件',
                '6. 用户点击"保存模板"',
                '7. 系统保存模板并显示成功提示',
                '8. 用户在检索界面点击"加载模板"',
                '9. 系统显示可用模板列表',
                '10. 用户选择要加载的模板',
                '11. 系统自动填充检索条件',
                '12. 用户修改条件后进行检索',
                '13. 用户可选择删除不需要的模板',
            ],
            'alt_flow': [
                '5a. 模板可包含多条检索条件组合',
                '6a. 用户可设置模板为"公开"或"私有"',
                '8a. 系统管理员可访问所有模板',
                '13a. 删除前系统提示确认',
            ]
        },
        {
            'name': 'UC-08',
            'title': '追踪查询过程',
            'func_name': '查询追踪功能',
            'actors': '普通用户、系统管理员',
            'description': '用户查看和分析自己或其他用户的查询历史和执行过程',
            'preconditions': '用户已登录系统；查询日志已记录；用户有相应权限',
            'postconditions': '查询追踪信息显示在页面上；追踪数据已记录',
            'main_flow': [
                '1. 用户访问"查询追踪"页面',
                '2. 系统显示查询历史列表',
                '3. 用户可输入过滤条件（用户名、时间范围等）',
                '4. 用户点击列表中的查询项',
                '5. 系统显示该查询的详细信息：查询词、执行时间、结果数等',
                '6. 系统显示查询执行流程图',
                '7. 用户可查看中间步骤的详细数据',
                '8. 用户可重新执行相同的查询',
                '9. 系统管理员可查看所有用户的查询记录',
            ],
            'alt_flow': [
                '3a. 支持按查询类型、是否成功等条件过滤',
                '6a. 流程图显示数据检索、处理、返回的各个环节',
                '8a. 用户可修改查询条件后重新执行',
            ]
        },
        {
            'name': 'UC-09',
            'title': '监控系统状态',
            'func_name': '系统监控功能',
            'actors': '系统管理员',
            'description': '系统管理员监控系统运行状态、性能指标、资源使用情况',
            'preconditions': '用户具有管理员权限；监控服务已启动；数据采集正常',
            'postconditions': '监控数据已更新；告警已触发（如适用）',
            'main_flow': [
                '1. 管理员访问"监控"页面',
                '2. 系统显示系统整体运行状态指示灯',
                '3. 系统显示关键性能指标仪表板：CPU、内存、磁盘、网络',
                '4. 系统实时更新各项指标（每秒刷新）',
                '5. 系统显示最近的告警和错误列表',
                '6. 管理员可点击告警项查看详情',
                '7. 系统显示告警发生的时间、等级、描述',
                '8. 管理员可对告警进行处理（标记已读、解决等）',
                '9. 系统显示检索请求数、平均响应时间等统计',
                '10. 管理员可设置告警阈值',
                '11. 管理员可查看系统日志和事件历史',
            ],
            'alt_flow': [
                '5a. 告警可按等级（高/中/低）过滤',
                '10a. 不同的指标有不同的告警阈值',
                '11a. 可按时间范围导出系统日志',
            ]
        },
        {
            'name': 'UC-10',
            'title': '用户登录登出',
            'func_name': '用户认证功能',
            'actors': '所有用户',
            'description': '用户登录系统进行身份验证，登出时退出系统',
            'preconditions': '认证服务可用；用户账号已创建',
            'postconditions': '用户会话已建立（登录）或已终止（登出）',
            'main_flow': [
                '1. 未登录用户访问系统',
                '2. 系统跳转到登录页面',
                '3. 用户输入用户名和密码',
                '4. 用户点击"登录"按钮',
                '5. 系统调用认证服务验证用户信息',
                '6. 验证成功，系统创建用户会话',
                '7. 系统跳转到首页（统一搜索）',
                '8. 用户在导航栏点击用户菜单',
                '9. 系统显示用户菜单选项',
                '10. 用户点击"登出"',
                '11. 系统清除用户会话',
                '12. 系统跳转到登录页面',
            ],
            'alt_flow': [
                '5a. 如果用户信息不正确，显示"用户名或密码错误"',
                '6a. 如果用户账号被锁定，显示"账号已锁定，请联系管理员"',
                '10a. 用户会话超时时，系统自动登出',
            ]
        },
    ]
    
    for i, uc in enumerate(use_cases):
        add_heading(doc, f"4.2.2.{i+1} {uc['title']}", level=4)
        
        # 用例表
        uc_table = doc.add_table(rows=1, cols=2)
        uc_table.style = 'Light Grid Accent 1'
        
        uc_data = [
            ('功能名称', uc['func_name']),
            ('子功能名称', ''),
            ('用例名称/标识', uc['name']),
            ('主要角色', uc['actors']),
            ('描述', uc['description']),
            ('前置条件', uc['preconditions']),
            ('后置条件', uc['postconditions']),
        ]
        
        for label, value in uc_data:
            row = uc_table.add_row()
            row.cells[0].text = label
            row.cells[0].paragraphs[0].runs[0].bold = True
            row.cells[1].text = value
        
        # 主事件流
        doc.add_heading('主事件流', level=5)
        for step in uc['main_flow']:
            doc.add_paragraph(step, style='List Number')
        
        # 可选事件流
        doc.add_heading('可选事件流', level=5)
        for alt in uc['alt_flow']:
            doc.add_paragraph(alt, style='List Bullet')
        
        doc.add_paragraph()
    
    doc.add_page_break()
    
    # ===== 10. 性能需求 =====
    add_heading(doc, '4.3 CSCI性能需求', level=2)
    doc.add_paragraph('系统的性能指标要求如下：')
    
    perf_table = doc.add_table(rows=1, cols=3)
    perf_table.style = 'Light Grid Accent 1'
    add_table_row(perf_table, ['性能指标', '指标值', '说明'], is_header=True)
    
    perf_data = [
        ('搜索响应时间', '< 3秒', '普通搜索请求的平均响应时间'),
        ('复杂查询响应时间', '< 10秒', '包含多个条件的复杂查询的响应时间'),
        ('系统可用性', '≥ 99.5%', '系统月度可用性'),
        ('并发用户数', '≥ 100', '系统支持的并发用户数'),
        ('数据库查询性能', '< 500ms', '单条SQL查询的执行时间'),
        ('日志搜索性能', '< 5秒', '对100万条日志的搜索时间'),
        ('AI对话响应时间', '< 5秒', 'AI对话的平均响应时间'),
        ('UI界面加载时间', '< 2秒', '页面首屏加载时间'),
        ('文件预览加载时间', '< 3秒', '文档预览的加载时间'),
        ('时间线绘制时间', '< 2秒', '时间线图表的绘制时间'),
    ]
    
    for metric, value, desc in perf_data:
        perf_table.add_row().cells[0].text = metric
        perf_table.rows[-1].cells[1].text = value
        perf_table.rows[-1].cells[2].text = desc
    
    # ===== 11. 系统特性 =====
    add_heading(doc, '4.4 系统特性', level=2)
    
    add_heading(doc, '4.4.1 多模式搜索', level=3)
    doc.add_paragraph(
        '系统支持10种以上的搜索模式和功能，包括：\n'
        '• 统一搜索 - 一站式检索多种数据源\n'
        '• 常规检索 - 支持多条件组合和布尔逻辑\n'
        '• AI对话 - 自然语言理解和智能检索\n'
        '• 浏览检索 - 目录树和时间线浏览\n'
        '• 日志检索 - 日志查询和分析\n'
        '• 文档预览 - 多格式文件预览\n'
        '• 语音检索 - 语音转文本检索'
    )
    
    add_heading(doc, '4.4.2 用户体验', level=3)
    doc.add_paragraph(
        '系统采用现代化的Web界面设计，提供以下特性：\n'
        '• 响应式设计，适配多种设备\n'
        '• 实时搜索建议和自动完成\n'
        '• 检索历史记录和快速重复\n'
        '• 多视角结果展示\n'
        '• 深色/浅色主题切换'
    )
    
    add_heading(doc, '4.4.3 数据安全', level=3)
    doc.add_paragraph(
        '系统提供完善的安全机制：\n'
        '• 用户身份验证和授权\n'
        '• 基于角色的访问控制(RBAC)\n'
        '• 数据加密传输(HTTPS)\n'
        '• 操作日志记录和审计\n'
        '• 敏感数据脱敏显示'
    )
    
    add_heading(doc, '4.4.4 可扩展性', level=3)
    doc.add_paragraph(
        '系统具有良好的可扩展性：\n'
        '• 模块化架构设计\n'
        '• 支持添加新的数据源\n'
        '• 支持自定义检索模板\n'
        '• 支持插件扩展机制\n'
        '• 支持水平扩展（分布式部署）'
    )
    
    doc.add_page_break()
    
    # ===== 12. 补充性需求 =====
    add_heading(doc, '5. 补充性需求', level=1)
    
    add_heading(doc, '5.1 可用性需求', level=2)
    doc.add_paragraph(
        '• 系统应提供清晰的帮助文档和使用指南\n'
        '• 搜索结果应按相关性排序\n'
        '• 应提供快速入门教程\n'
        '• 应支持多语言界面（中文、英文）'
    )
    
    add_heading(doc, '5.2 可维护性需求', level=2)
    doc.add_paragraph(
        '• 代码应遵循编码规范和最佳实践\n'
        '• 应提供详细的代码注释和文档\n'
        '• 应支持日志输出和调试模式\n'
        '• 应提供配置文件用于参数调整'
    )
    
    add_heading(doc, '5.3 兼容性需求', level=2)
    doc.add_paragraph(
        '• 应支持Windows、Linux、macOS操作系统\n'
        '• 应兼容主流浏览器（Chrome、Firefox、Safari、Edge）\n'
        '• 应支持不同分辨率的显示器\n'
        '• 应兼容不同版本的数据库和中间件'
    )
    
    add_heading(doc, '5.4 本地化需求', level=2)
    doc.add_paragraph(
        '• 系统界面支持中英文切换\n'
        '• 日期时间格式应根据地区自动调整\n'
        '• 应支持中文搜索和分词\n'
        '• 应支持多字符编码（UTF-8）'
    )
    
    add_heading(doc, '5.5 其他需求', level=2)
    doc.add_paragraph(
        '• 系统应支持数据导入和导出\n'
        '• 应提供数据备份和恢复功能\n'
        '• 应支持定时任务和自动化处理\n'
        '• 应提供API接口供第三方系统集成'
    )
    
    doc.add_page_break()
    
    # ===== 13. 附录 =====
    add_heading(doc, '附录', level=1)
    
    add_heading(doc, 'A. 系统架构图', level=2)
    doc.add_paragraph(
        '[系统架构图说明]\n\n'
        '前端层 ←→ API网关 ←→ 业务层 ←→ 数据层\n\n'
        '前端层：Vue 3 + TypeScript + Element Plus\n'
        'API网关：Express.js\n'
        '业务层：各类检索、处理服务\n'
        '数据层：MySQL、ES、Redis等'
    )
    
    add_heading(doc, 'B. 部署环境需求', level=2)
    doc.add_paragraph(
        '操作系统：CentOS 7+ / Ubuntu 18.04+ / Windows Server 2016+\n'
        '运行环境：Node.js 14+\n'
        '数据库：MySQL 5.7+ / PostgreSQL 11+\n'
        '消息队列：RabbitMQ 3.8+ / Kafka 2.0+\n'
        '缓存：Redis 5.0+\n'
        '搜索引擎：Elasticsearch 7.0+'
    )
    
    add_heading(doc, 'C. 术语缩写表', level=2)
    abbr_table = doc.add_table(rows=1, cols=2)
    abbr_table.style = 'Light Grid Accent 1'
    add_table_row(abbr_table, ['缩写', '完整名称'], is_header=True)
    
    abbrs = [
        ('CSCI', 'Computer Software Configuration Item (计算机软件配置项)'),
        ('SRS', 'Software Requirements Specification (软件需求规格说明书)'),
        ('UI', 'User Interface (用户界面)'),
        ('API', 'Application Programming Interface (应用程序编程接口)'),
        ('RBAC', 'Role-Based Access Control (基于角色的访问控制)'),
        ('HTTP/HTTPS', '超文本传输协议/安全超文本传输协议'),
        ('JSON', 'JavaScript Object Notation (JavaScript对象表示法)'),
        ('YAML', 'Yet Another Markup Language (又一种标记语言)'),
        ('PDF', 'Portable Document Format (便携式文档格式)'),
        ('CSV', 'Comma Separated Values (逗号分隔值)'),
        ('ES', 'Elasticsearch (搜索和分析引擎)'),
        ('SQL', 'Structured Query Language (结构化查询语言)'),
    ]
    
    for abbr, full in abbrs:
        abbr_table.add_row().cells[0].text = abbr
        abbr_table.rows[-1].cells[1].text = full
    
    # 保存文档
    doc.save('c:\\Users\\lenovo\\Desktop\\AISearch\\AISearch_需求规格说明书.docx')
    print('✓ 需求规格说明书已生成！')
    print('  文件位置: C:\\Users\\lenovo\\Desktop\\AISearch\\AISearch_需求规格说明书.docx')

if __name__ == '__main__':
    create_requirements_doc()
