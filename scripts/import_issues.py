from __future__ import annotations

import json
import os
import re
from pathlib import Path

from docx import Document
import pdfplumber

ROOT = Path(__file__).resolve().parents[1]
UPLOAD = Path(os.environ.get("JOURNAL_UPLOAD_DIR", ROOT / "imports"))
OUTPUT = ROOT / "contracts/content/issues.json"


def clean(value: str | None) -> str:
    if not value:
        return ""
    text = re.sub(r"\s+", " ", value.replace("\n", "")).strip()
    if "“" not in text:
        text = re.sub(r"”([^”]+)”", r"“\1”", text)
    return text


def table_data(table) -> list[list[str]]:
    return [[clean(cell.text) for cell in row.cells] for row in table.rows]


def paragraph(value: str, note: bool = False) -> dict:
    result = {"type": "paragraph", "text": clean(value)}
    if note:
        result["note"] = True
    return result


def heading(value: str) -> dict:
    return {"type": "heading", "text": clean(value)}


def table(headers: list[str], rows: list[list[str]], caption: str = "") -> dict:
    result = {
        "type": "table",
        "headers": [clean(item) for item in headers],
        "rows": [[clean(cell) for cell in row] for row in rows],
    }
    if caption:
        result["caption"] = clean(caption)
    return result


def news(rows: list[list[str]], pdf_order: bool = False) -> dict:
    items = []
    for row in rows:
        if pdf_order:
            number, region, category, title, summary, evidence, impact = row
        else:
            number, region, title, summary, evidence, impact, category = row
        items.append({
            "id": f"news-{number}",
            "number": int(number),
            "region": clean(region),
            "category": clean(category),
            "title": clean(title),
            "summary": clean(summary),
            "evidence": clean(evidence),
            "impact": clean(impact),
        })
    return {"type": "news", "items": items}


def listing(items: list[str]) -> dict:
    return {"type": "list", "items": [re.sub(r"^\d+\.\s*", "", clean(item)) for item in items]}


def section(key: str, title: str, blocks: list[dict], description: str = "") -> dict:
    result = {"id": key, "title": clean(title), "blocks": blocks}
    if description:
        result["description"] = clean(description)
    return result


def early_november() -> dict:
    doc = Document(UPLOAD / "港航信息半月汇总_2026年11月上.docx")
    tables = [table_data(item) for item in doc.tables]
    return {
        "slug": "2026-11-early",
        "issueNumber": "2026年11月上",
        "issueLabel": "NOVEMBER I · 2026",
        "title": "绿色续航，枢纽进阶",
        "englishTitle": "GREEN CORRIDOR",
        "coverTheme": "green",
        "summary": "深圳港累计吞吐量突破3000万标箱，绿色甲醇加注迈入常态化；从口岸保障到全球运力，观察枢纽能力与航运网络的新变化。",
        "window": "2026年11月1日—11月16日",
        "compiledAt": "2026年11月16日",
        "publishedAt": "2026-11-16T08:00:00.000Z",
        "stats": [
            {"value": "3010万", "label": "深圳港累计标箱（截至10月17日）"},
            {"value": "19条", "label": "半月港航动态"},
            {"value": "29.18%", "label": "10月GCSP综合准班率"},
        ],
        "intro": [
            "信息窗口：2026年11月1日—11月16日（含10月末发布、窗口内持续披露并发酵的事项）。",
            "本期共采集候选信息约30条，按来源可信度30%、内容价值25%、时效性20%、相关性15%、完整性10%五维加权评分，剔除加权得分低于6分者10条，保留20条，保留率约67%。深圳本地条目全部保留；政策类信息已核对原文，航线与运力类数据均注明统计口径。",
        ],
        "sections": [
            section("port-data", "一、深圳港集装箱数据", [
                paragraph("统计口径说明：全港数据为深圳市交通运输局发布口径（截至2026年10月17日）；盐田港区为深圳海关统计口径（前三季度）及深圳港集团运营口径（上半年）；蛇口、赤湾、大铲湾港区本期未见官方分列数据披露，按全港汇总口径列示并标注。环比栏以去年同期达成同一规模的时点作为参照。"),
                table(tables[0][0], tables[0][1:]),
                paragraph("配套运行指标（1—9月／截至9月末）：水路集疏运占比33.4%（2019年组合港体系启动时为27.7%）；组合港航线累计50条、覆盖省内11市；内陆港33个、海铁联运线路45条，内陆港模式完成吞吐量20.9万标箱（+49%）；海运整车及汽车KD件吞吐量超29万辆（+40.7%）；全港岸电用电4770万度（+34%），LNG加注超44万立方米（+19.4%）。"),
                paragraph("国际班轮准班率：全球集装箱班轮准班率指数（GCSP）2026年10月全球主干航线综合准班率指数29.18%，较上期（9月32.31%）下降3.13个百分点；其中到离港服务准班率25.13%、收发货服务准班率33.22%。"),
                paragraph("来源：上海航运交易研究所（筹），每月上旬发布上月指数；系全球主干航线口径，非深圳港单港口径，仅供趋势参照。", True),
            ], "全港与重点港区数据、配套运行指标及国际班轮准班率。"),
            section("news", "二、半月港航动态", [news(tables[1][1:])], "按深圳本地、大湾区、国内其他与国际排序，共19条。"),
            section("excluded", "三、剔除信息说明", [table(tables[2][0], tables[2][1:])], "加权得分低于6分的示例及剔除原因。"),
            section("sources", "四、本期主要信源", [listing([
                "A级：深圳市交通运输局、深圳海事局、交通运输部、海关总署、深圳海关、广州市港务局、香港特区政府新闻处／新华社、上海航运交易研究所（筹）（SCFI／CCFI／GCSP官网）。",
                "B级：中国水运报／中国水运网、中国交通报、央广网、证券时报／财联社、中国航务周刊、Flexport、The Loadstar、Splash247、东方财富／新浪财经（公告转载）。",
                "数据核实：Drewry（WCI、空班追踪、IACI）、Freightos（FBX及周度市场更新）、Alphaliner（Top100及月报）、Linerlytica、ING、Sea-Intelligence。",
            ])], "按任务分级列示主要信源与数据核验渠道。"),
        ],
    }


def late_november() -> dict:
    doc = Document(UPLOAD / "港航信息半月汇总_2026年11月下 .docx")
    tables = [table_data(item) for item in doc.tables]
    return {
        "slug": "2026-11-late",
        "issueNumber": "2026年11月下",
        "issueLabel": "NOVEMBER II · 2026",
        "volumeLabel": "第24期",
        "title": "复航加速，运价分化",
        "englishTitle": "ROUTES IN FLUX",
        "coverTheme": "routes",
        "summary": "苏伊士复航进入运力释放阶段，欧地与美线走势分化；APEC口岸保障平稳落地，持续跟踪贸易政策、港口运营与供应链风险。",
        "window": "2026年11月16日—12月1日",
        "compiledAt": "2026年12月1日",
        "publishedAt": "2026-12-01T08:00:00.000Z",
        "stats": [
            {"value": "2828.60万", "label": "深圳港1—9月累计标箱"},
            {"value": "10条", "label": "半月港航动态"},
            {"value": "60%", "label": "已回归苏伊士的亚欧运力"},
        ],
        "intro": [
            "本期共采集港航信息15条，经来源可信度、内容价值、时效性、相关性、完整性五维加权评分筛选，保留10条，保留率约67%；其中深圳本地条目3条全部保留。政策类信息已逐一核对发文部门与文件原文，运力回归类数据均注明统计口径（按运力）。",
        ],
        "sections": [
            section("port-data", "一、深圳港集装箱数据", [
                heading("（一）吞吐量完成情况"),
                table(tables[0][0], tables[0][1:]),
                heading("（二）国际班轮准班率"),
                paragraph("据上海航运交易研究所（筹）发布的全球集装箱班轮准班率指数（GCSP），最新一期仍为2026年10月数据：综合准班率29.18%（环比下降3.13个百分点），其中到离港准班率25.13%、收发货准班率33.22%。11月指数预计12月上旬发布，届时补录。"),
                heading("（三）数据口径与缺口说明"),
                paragraph("深圳港半月度、分港区月度分列数据无官方公开发布渠道，本期以深圳市交通运输局月度运营报表为最新官方口径；10月月报预计12月上旬发布。全年冲刺参照2025年全年3500万标箱基数（开港以来新高）。"),
            ], "月度吞吐量、准班率与公开数据缺口。"),
            section("news", "二、半月港航动态", [news(tables[1][1:])], "从APEC会议保障到苏伊士复航，共10条。"),
            section("freight", "三、运价指数监测", [
                paragraph("本期运价总体呈“美线探底、欧地走强、区内回暖”格局，具体监测数据如下。"),
                table(tables[2][0], tables[2][1:]),
            ], "SCFI、CCFI、WCI、FBX与IACI两期对比。"),
            section("follow-up", "四、上期重点跟踪事项落实情况", [table(tables[3][0], tables[3][1:])], "对上期8项重点事项逐条复盘。"),
            section("next", "五、下期重点跟踪", [listing([
                "12月PSS（1000—1600美元／FEU）实际执行率与跨太平洋运价春节前走势。",
                "美“产能过剩”301拟议关税后续程序及中方反制（最早2027年1月，与中美休战到期时点重叠）。",
                "阳明MD1航线12月复航执行、Premier联盟三航线恢复进展及马士基2027年3月全面复航目标。",
                "LA／LB临时协议会员投票结果及两港铁路停留时间变化。",
                "深圳市10月交通运输月报、深圳海关前11个月数据、广州港11月生产公告、GCSP 11月准班率。",
                "盐田东作业区剩余泊位投用节点与深圳港全年箱量收官。",
            ]), paragraph("附：本期剔除项说明——盐田港10月2日单船28684标箱装卸纪录（窗口外）；香港海运周一般性议程与论坛发言（无增量数据）；USTR 11月6日延长178项301豁免及船舶港口费暂停至2027年1月9日（与上期交通运输部2026年第90号公告同源事项）；货运代理平台11月运价评论（C级单源，已由WCI／SCFI／FBX覆盖）。", True)], "六项下期待办及本期剔除项说明。"),
        ],
    }


def pdf_tables() -> dict[int, list[list[list[str]]]]:
    result = {}
    with pdfplumber.open(UPLOAD / "港航信息半月汇总_2026年12月上.pdf") as pdf:
        for index, page in enumerate(pdf.pages, start=1):
            extracted = page.extract_tables()
            if extracted:
                result[index] = extracted
    return result


def december_news(tables: dict[int, list[list[list[str]]]]) -> list[list[str]]:
    items: list[list[str]] = []
    current: list[str] | None = None
    for page in range(4, 14):
        for source in tables.get(page, []):
            for raw in source[1:]:
                row = [clean(cell) for cell in raw]
                if len(row) != 7:
                    continue
                if row[0].isdigit():
                    if current:
                        items.append(current)
                    current = row
                elif current:
                    current = [old + new for old, new in zip(current, row)]
    if current:
        items.append(current)
    if len(items) != 13 or [int(row[0]) for row in items] != list(range(1, 14)):
        raise RuntimeError("十二月上动态表拼接校验失败")
    return items


def early_december() -> dict:
    tables = pdf_tables()
    overall = tables[2][0]
    freight = tables[14][0]
    dynamics = december_news(tables)
    return {
        "slug": "2026-12-early",
        "issueNumber": "2026年12月上",
        "issueLabel": "DECEMBER I · 2026",
        "title": "高位运行，欧地领涨",
        "englishTitle": "YEAR-END MOMENTUM",
        "coverTheme": "momentum",
        "summary": "深圳港生产延续高位运行，外贸进出口保持增长；苏伊士复航执行与春节前出货叠加，欧地运价领涨，美西港口劳资风险解除。",
        "window": "2026年12月1日—12月16日",
        "compiledAt": "2026年12月16日",
        "publishedAt": "2026-12-16T08:00:00.000Z",
        "stats": [
            {"value": "3150.80万", "label": "深圳港1—10月累计标箱"},
            {"value": "13条", "label": "半月港航动态"},
            {"value": "3715.63", "label": "12月11日SCFI综合指数"},
        ],
        "intro": [
            "本期覆盖2026年12月1日至16日。半月内，深圳港生产延续高位运行态势，深圳外贸进出口增速继续领跑全国主要城市；全球航运市场进入“苏伊士复航执行期”与“春节前出货启动期”叠加阶段，欧地航线运价显著领涨，美西港口劳资风险落地解除。",
            "本期共收录半月动态13条（深圳本地7条、大湾区2条、国内其他1条、国际3条），同步对SCFI、CCFI、WCI、FBX四项运价指数开展两期对比监测，并对上期10项重点跟踪事项逐条闭环。",
        ],
        "sections": [
            section("port-data", "一、深圳港集装箱数据", [
                heading("（一）总体完成情况"),
                paragraph("深圳市交通运输局12月7日发布10月份月报：10月单月深圳港完成集装箱吞吐量322.20万标准箱，同比增长2.93%；1—10月累计完成3150.80万标准箱，同比增长7.41%。环比看，10月单月较9月的326.73万标准箱回落约1.4%（据两期月报推算），属正常月度波动，单月规模仍稳处320万标准箱以上的历史高位平台。"),
                paragraph("2025年全年深圳港集装箱吞吐量突破3500万标准箱、同比增长超5%（新华社2026年1月2日）。按1—10月累计增速7.41%测算，2026年全年吞吐量有望再创历史新高，向3700万标准箱量级迈进。11月单月及全年正式数据预计2027年1月初由市交通运输局发布，本期列入下期跟踪。"),
                table(overall[0], overall[1:]),
                heading("（二）分港区情况"),
                paragraph("盐田港区：前三季度集装箱吞吐量已突破1200万标准箱（海关口径，上期已报），本期无月度分列数据更新。盐田区12月5日在2026深圳全球招商大会专项考察活动中披露：盐田港承担广东省超三分之一外贸进出口集装箱货量、全国对美贸易约四分之一集装箱货量，每周运营近百条国际航线。"),
                paragraph("蛇口、赤湾、大铲湾港区：暂无官方月度分列公开数据，本期持续跟踪。西部港区本期标志性事件为妈湾智慧港完成首次绿色甲醇加注（详见半月动态第4条）。"),
                heading("（三）国际班轮准班率"),
                paragraph("上海航运交易所全球集装箱班轮准班率指数（GCSP）：2026年11月期全球主干航线综合准班率27.27%，较上期下降1.91个百分点，连续两期回落（10月期为29.18%）；其中到离港服务准班率24.42%，较上期下降0.72个百分点。"),
                paragraph("Sea-Intelligence第183期报告（11月26日发布）：10月全球班轮准班率46.6%，环比下降3.7个百分点，为2022年9月以来最低水平。"),
                paragraph("口径说明：GCSP侧重全球主干航线到离港及收发货作业准班统计，Sea-Intelligence侧重船期到达偏差统计，两套指标绝对值不可直接比较；但变动方向一致，均指向苏伊士复航过渡期班轮网络调整对准班率的阶段性拖累。", True),
            ], "10月总体数据、分港区进展与两套准班率口径。"),
            section("news", "二、半月港航动态", [news(dynamics, pdf_order=True)], "深圳本地7条、大湾区2条、国内其他1条、国际3条。"),
            section("freight", "三、运价指数监测", [
                heading("（一）两期对比"),
                table(freight[0], freight[1:]),
                heading("（二）走势简评"),
                paragraph("12月1日起各航线旺季附加费（PSS）基本落地，叠加春节前出货启动与欧地航线运力阶段性偏紧，欧地运价显著领涨：FBX亚洲—地中海航线两周累计上涨约50%，上海—热那亚两周累计上涨约22%。美线在运力宽松背景下表现平淡，FBX亚洲—美西单周回落9%。苏伊士复航释放的运力（10月以来约300万标准箱）尚未集中投放主干航线，短期运价获得支撑；但中期供给回归压力渐显，预计春节前运价高位震荡，春节后回落风险加大，需关注空班率与装载率的匹配情况。"),
            ], "四项运价指数对比及“欧强美弱”走势简评。"),
            section("follow-up", "四、上期重点跟踪事项落实情况", [listing([
                "1. 12月旺季附加费（PSS）执行率——已落实。12月1日起各航线PSS基本执行，欧地线涨幅兑现（FBX地中海单周+20%、WCI上海—热那亚两周累计约+22%），美线执行一般（FBX美西单周-9%）。结论：呈“欧强美弱”格局。",
                "2. 301调查后续程序——推进中。评论截止2027年1月5日、听证会2027年1月25日；高盛预计实施或推迟至2027年2月底／3月；对华主方案合计最高加征20%（已适用12.5%税率的商品最多再加7.5个百分点，部分商品上限10%，部分豁免）。经济日报（12月3日）、第一财经（12月15日）均研判影响总体可控。转入下期继续跟踪。",
                "3. 洛杉矶／长滩港保安人员合同投票——已闭环。12月10日投票批准四年期新合同，罢工风险解除（详见动态第12条）。",
                "4. 苏伊士复航执行（阳明MD1／Premier联盟、马士基）——推进中。“YM TRUST”轮12月7日抵达达米埃塔，MD1航线复航如期执行；年底前Premier联盟将恢复1条西北欧、2条地中海航线（合计约占联盟大欧洲舱位三至四成）；Gemini联盟AE1／AE2／AE3切换启动；马士基2027年3月全面恢复目标未变。",
                "5. 深圳港11月及全年集装箱吞吐量——未发布。预计2027年1月初发布，转入下期跟踪；本期已收录10月月报数据。",
                "6. 深圳港10月月报——已闭环。12月7日发布，已收录。",
                "7. 深圳海关前11个月数据——已闭环。12月11日发布，已收录。",
                "8. 广州港11月数据——已闭环。12月1日公告，已收录。",
                "9. GCSP 2026年11月期准班率——已闭环。综合准班率27.27%（-1.91个百分点）、到离港24.42%（-0.72个百分点），已收录。",
                "10. 盐田东作业区进展——本期无新增公开进展，持续跟踪。",
            ])], "上期10项重点事项逐条闭环或转入继续跟踪。"),
            section("next", "五、下期重点跟踪", [listing([
                "深圳港11月单月及2026年全年集装箱吞吐量（预计2027年1月初发布）：关注全年能否站上3700万标准箱量级。",
                "苏伊士复航深化：“ONE SYNERGY”轮12月28日抵达比雷埃夫斯的执行情况；Gemini联盟AE1／AE2／AE3切换节奏及达飞、地中海航运后续调线；马士基2027年3月全面恢复目标的执行路径。",
                "301调查程序节点：2027年1月5日评论截止、1月25日听证会，关注最终实施时点、税率结构及对美线货量的传导。",
                "美线劳资后续：ILWU与PMA海岸总合同2028年7月到期，警惕谈判提前升温及货量前置效应。",
                "运价走势：SCFI连续回升的可持续性；春节（2027年2月上旬）前出货高峰与空班率的匹配情况；FBX地中海航线累计涨幅的回吐风险。",
                "深圳海关2026年全年进出口数据（预计2027年1月中旬发布）。",
                "盐田东作业区后续泊位建设及投产安排。",
            ])], "七项下期重点观察事项。"),
            section("excluded", "附：本期剔除项说明", [listing([
                "交通运输部11月30日发布会1—10月港口数据：上期已报道，为避免重复，本期不再作为新动态收录，仅在跟踪闭环中引用。",
                "“小漠港—阿联酋”滚装外贸航线开通：经核实开通于2026年8月4日，属窗口外旧闻，剔除。",
                "达飞“CMA CGM Jacques Saadé”轮苏伊士通航及FAL1航线调整：为2025年12月旧闻，剔除。",
                "盐田东作业区首批两个泊位竣工验收：2026年7月事项，上期已注明，剔除。",
                "香港葵青货柜码头智能化进展（无人内运车、遥距起重机）：发布于11月11日，超出本期窗口，列为存量背景，剔除。",
                "盐田区低空经济签约细节：非港航核心业务，剔除，仅保留招商大会港航相关内容。",
                "若干货代平台运价评论：C级单一信源，可信度不足，剔除。",
                "Alphaliner“宁波舟山港上半年2290万标准箱超越新加坡”：存量数据且发布时点不在本期窗口，剔除。",
            ])], "八项剔除信息及理由。"),
            section("sources", "信息来源说明", [
                paragraph("本汇总信息按来源可信度分级管理：A级（交通运输部、海关总署、深圳市政府在线、深圳市交通运输局、广东省政府、深圳发布、上海航运交易所、中国物流与采购联合会、深圳海关等，可直接引用）；B级（中国水运报、中国贸易报、深圳港集团、盐田国际、招商港口、广州港集团、青岛港、海事服务网、搜航网、海运网、Lloyd's List、Journal of Commerce等行业主流媒体与企业官方渠道）；C级（行业自媒体，须经至少两个独立信源交叉验证）。"),
                paragraph("运价与运力数据经Drewry WCI、Freightos FBX、Linerlytica、Sea-Intelligence、Alphaliner交叉核实。筛选按来源可信度30%、内容价值25%、时效性20%、相关性15%、完整性10%五维加权评分，剔除加权得分低于6分的信息；本期共评估候选信息20条，保留13条，保留率约65%（控制在50%—70%区间），深圳本地条目全部保留。"),
                paragraph("本汇总仅供内部参考，数据以官方最终发布为准。", True),
            ], "信源分级、交叉核验与使用边界。"),
        ],
    }


def public_issue(issue: dict) -> dict:
    """Remove editorial screening notes from the public website only."""
    issue["sections"] = [
        section for section in issue["sections"]
        if section["id"] not in {"excluded", "sources"}
    ]
    for section in issue["sections"]:
        section["blocks"] = [
            block for block in section["blocks"]
            if not (
                block["type"] == "paragraph"
                and block.get("text", "").startswith("附：本期剔除项说明")
            )
        ]
        if section["id"] == "next":
            section["description"] = section["description"].replace("及本期剔除项说明", "")
    return issue


def main() -> None:
    issues = [public_issue(issue) for issue in [early_november(), late_november(), early_december()]]
    counts = [len(next(block for section in issue["sections"] if section["id"] == "news" for block in section["blocks"] if block["type"] == "news")["items"]) for issue in issues]
    if counts != [19, 10, 13]:
        raise RuntimeError(f"动态条数校验失败：{counts}")
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(issues, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"已生成 {len(issues)} 期内容；动态条数：{counts}；文件：{OUTPUT}")


if __name__ == "__main__":
    main()
