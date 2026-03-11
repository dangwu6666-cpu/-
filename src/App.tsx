/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { 
  Clapperboard, Loader2, Wand2, FileText, AlignLeft, Settings, X, Save, 
  Film, Globe, Users, ListTree, FilePlus, PenTool, Sparkles, RefreshCw, Menu,
  BookOpen, Plus, Check, Copy, MessageSquare, Library, Download, ArrowRight,
  AlertCircle, Square, Moon, Sun, Maximize, Minimize, History, Archive, Trash2
} from 'lucide-react';

// --- 工具配置与默认提示词 ---
const CATEGORIES = [
  {
    name: '影视改编',
    tools: [
      { 
        id: 'novelToScript', 
        name: '小说转剧本', 
        icon: Film, 
        nextTool: 'scriptToStoryboard',
        placeholder: '在此粘贴小说片段...\n\n例如：\n林风推开那扇沉重的木门，灰尘扑面而来。他咳嗽了两声，借着月光看到大厅中央摆着一口黑色的棺材...', 
        defaultPrompt: `你是一个资深影视编剧。请将用户提供的小说片段改编成专业的影视剧本格式。

【核心要求】
1. 场景标题：必须包含内景/外景、地点、时间（如：内景 废弃古宅 夜）。
2. 视觉化表达：将小说中的心理描写转化为可以通过镜头拍摄出来的动作、神态或细节。
3. 角色与对白：明确标注说话的角色，对白要符合人物性格，可加入括号提示（如动作、语气）。
4. 格式规范：排版清晰，动作描写与对白分离，具有极强的画面感和可拍摄性。` 
      },
      { 
        id: 'scriptToStoryboard', 
        name: '剧本转分镜', 
        icon: Clapperboard, 
        placeholder: '在此粘贴您的剧本内容...\n\n例如：\n男主走在雨夜的街道上，心情沉重。突然，他听到身后有脚步声...', 
        defaultPrompt: `你是一个拥有多年经验的专业影视导演和分镜师。请根据用户提供的剧本，设计一套详细、专业、可执行的视频分镜脚本。

【核心要求】
1. 时长控制：每个分镜的时长必须严格控制在 6 秒以内，节奏紧凑。
2. 视听连贯：上下镜头之间的衔接必须流畅自然，符合影视视听语言规律。
3. 细节丰富：包含 镜头编号、预估时长、景别、运镜、特效与光影、声音设计。
4. 精确到秒：画面与动作描述必须精确拆解到每一秒。

请以纯文本段落的形式输出，不要使用表格。` 
      }
    ]
  },
  {
    name: '小说创作',
    tools: [
      { 
        id: 'worldview', 
        name: '世界观设计', 
        icon: Globe, 
        nextTool: 'outline',
        placeholder: '简述您的故事背景或核心设定...\n\n例如：\n一个人类与机械共存的赛博朋克世界，但魔法力量正在逐渐复苏...', 
        defaultPrompt: `你是一个顶级的小说世界观架构师。请根据用户的初步构思，设计一个宏大且逻辑严密的世界观。

【输出维度】
1. 时代背景与起源：世界的诞生、核心历史事件。
2. 地理与环境：核心大陆、重要城市、特殊地貌及气候。
3. 力量体系：魔法/科技/武道的核心规则、等级划分、代价与限制。
4. 社会与政治：主要势力、阶层划分、政治体制。
5. 经济与文化：流通货币、核心产业、风俗信仰。
6. 核心矛盾：当前世界面临的最大危机或阵营冲突。` 
      },
      { 
        id: 'outline', 
        name: '设计大纲', 
        icon: ListTree, 
        nextTool: 'character',
        placeholder: '输入故事的核心创意、主线或简介...\n\n例如：\n一个普通高中生意外获得了一本可以预知未来的日记，他试图用它拯救即将死于车祸的暗恋对象...', 
        defaultPrompt: `你是一个金牌小说编辑。请根据用户的创意，设计一份结构完整、节奏紧凑的小说大纲。

【输出要求】
请采用经典的“三幕式结构”或“救猫咪节拍表”进行拆解：
1. 故事一句话简介（Logline）。
2. 核心看点与卖点分析。
3. 第一幕（开端）：日常状态、触发事件、进入第二幕的转折。
4. 第二幕（发展）：试错与探索、中点（重大转变）、灵魂黑夜（最低谷）。
5. 第三幕（结局）：高潮决战、结局与余波。
6. 重要的支线剧情建议。` 
      },
      { 
        id: 'character', 
        name: '人物设定', 
        icon: Users, 
        nextTool: 'chapterOutline',
        placeholder: '输入角色的基本信息（如果已生成世界观和大纲并存入设定集，AI会自动结合它们进行设计）...\n\n例如：\n男主，25岁，表面是个落魄侦探，实际是拥有读心术的异能者，性格有点玩世不恭...', 
        defaultPrompt: `你是一个专业的小说作者和角色设计师。请根据用户的简单描述，丰满并设计出一个立体的人物设定。

【核心要求】
如果上下文中提供了“世界观”或“大纲”信息，请务必让该人物的设定（如能力、背景、动机、社会地位）完美契合该世界观的规则与大纲的剧情走向。如果用户是独立添加人物，请仅根据用户的描述进行发散。

【输出维度】
1. 基本信息：姓名、年龄、性别、身份/职业。
2. 外貌特征：体型、容貌、穿搭风格、标志性特征。
3. 性格画像：性格标签、MBTI类型、口头禅、习惯性小动作。
4. 背景故事：童年经历、人生的重大转折点（需贴合世界观历史）。
5. 核心驱动力：他/她最渴望得到什么？最害怕失去什么？（需贴合大纲主线）。
6. 优缺点：突出的能力与致命的弱点（Flaw）。
7. 成长弧光：在故事中他/她将经历怎样的心理转变。` 
      },
      { 
        id: 'chapterOutline', 
        name: '设计章节', 
        icon: FilePlus, 
        nextTool: 'expandChapter',
        placeholder: '输入本章要发生的主要情节或大纲节点...\n\n例如：\n主角潜入敌方基地，发现了反派的真实阴谋，并在撤退时被守卫发现，发生战斗...', 
        defaultPrompt: `你是一个小说结构拆解专家。请根据用户提供的大纲节点或情节摘要，设计详细的单章细纲。

【输出要求】
1. 本章核心目的：推动了什么剧情？揭示了什么信息？
2. 出场人物与视角：明确本章的POV（视点人物）。
3. 场景划分：
   - 场景一：[地点] - [发生的事情] - [情绪起伏]
   - 场景二：[地点] - [发生的事情] - [情绪起伏]
4. 核心冲突：本章最大的矛盾点是什么？
5. 结尾悬念（钩子）：本章结尾如何留出悬念，吸引读者看下一章？` 
      },
      { 
        id: 'expandChapter', 
        name: '扩写章节', 
        icon: PenTool, 
        placeholder: '输入简短的情节描述或细纲，AI将为您扩写成文...\n\n例如：\n两人在咖啡馆见面，女主提出分手，男主试图挽留但失败，女主决绝离开，外面开始下雨。', 
        defaultPrompt: `你是一个文笔极佳的畅销书作家。请根据用户提供的简短情节描述或细纲，扩写成一篇完整、生动的小说章节。

【核心要求】
1. 细节描写：注重“展示而非告知”（Show, don't tell），增加丰富的感官细节（视觉、听觉、嗅觉等）。
2. 环境渲染：通过环境描写来烘托人物的心境和氛围。
3. 人物塑造：加入生动的神态、动作描写和符合人设的精彩对话。
4. 节奏把控：张弛有度，情感铺垫自然，冲突爆发有力。
5. 字数与排版：段落切分适中，适合手机端阅读体验。` 
      }
    ]
  },
  {
    name: '文章处理',
    tools: [
      { 
        id: 'polish', 
        name: '文章润色', 
        icon: Sparkles, 
        nextTool: 'rewrite',
        placeholder: '粘贴需要润色的文章内容...', 
        defaultPrompt: `你是一个资深文字编辑。请对用户提供的文章进行深度润色。

【润色要求】
1. 基础纠错：修正错别字、标点错误和语病。
2. 提升流畅度：优化句子结构，消除生硬和啰嗦的表达，使行文如流水。
3. 词汇升级：在保持原意的前提下，使用更精准、更具表现力或更高级的词汇。
4. 增强感染力：根据文章的体裁（如抒情、议论、叙事），强化其情感共鸣或逻辑说服力。
请直接输出润色后的正文，并在文末简要列出你做了哪些主要修改。` 
      },
      { 
        id: 'rewrite', 
        name: '文章洗稿', 
        icon: RefreshCw, 
        placeholder: '粘贴需要重写/洗稿的文章内容...', 
        defaultPrompt: `你是一个高级伪原创专家。请将用户提供的文章进行全面重写（洗稿）。

【重写要求】
1. 核心保留：必须完整保留原文的核心观点、数据和关键信息。
2. 结构重组：打乱原有的段落顺序，采用全新的逻辑框架进行叙述（如倒叙、总分总互换等）。
3. 表达替换：全面替换同义词、成语和句式结构，改变原有的叙事视角或语气。
4. 降重目标：确保重写后的文章在查重系统中重复率极低，看起来像是一篇全新的原创文章。
请直接输出重写后的文章。` 
      }
    ]
  }
];

// 获取所有工具的扁平列表方便查找
const ALL_TOOLS = CATEGORIES.flatMap(c => c.tools);

export default function App() {
  // --- 状态管理 ---
  const [activeToolId, setActiveToolId] = useState(ALL_TOOLS[0].id);
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false); // 移动端侧边栏控制
  
  // Settings State
  const [showSettings, setShowSettings] = useState(false);
  const [apiUrl, setApiUrl] = useState('https://api.yunwu.ai/v1');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('gpt-4o');
  const [systemPrompt, setSystemPrompt] = useState('');

  // Context State
  const [globalContext, setGlobalContext] = useState('');
  const [showContextModal, setShowContextModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [addedToContext, setAddedToContext] = useState(false);

  // Prompt Library State
  const [savedPrompts, setSavedPrompts] = useState<Record<string, any[]>>({});
  const [promptNameInput, setPromptNameInput] = useState('');
  const [novelType, setNovelType] = useState('通用');
  const [selectedPromptId, setSelectedPromptId] = useState('default');
  const [showPromptModal, setShowPromptModal] = useState(false);
  const [showGlobalPromptsModal, setShowGlobalPromptsModal] = useState(false);
  const [globalToolId, setGlobalToolId] = useState(ALL_TOOLS[0].id);
  const [globalSelectedPromptId, setGlobalSelectedPromptId] = useState('default');
  const [globalSystemPrompt, setGlobalSystemPrompt] = useState(ALL_TOOLS[0].defaultPrompt);
  const [globalPromptNameInput, setGlobalPromptNameInput] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [confirmClearContext, setConfirmClearContext] = useState(false);
  const [keyStatus, setKeyStatus] = useState<'idle' | 'validating' | 'valid' | 'invalid' | 'missing'>('idle');
  const [refineText, setRefineText] = useState('');

  // UI & History State
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  const activeTool = ALL_TOOLS.find(t => t.id === activeToolId) || ALL_TOOLS[0];

  const validateApiKey = async (url: string, key: string) => {
    if (!key.trim()) {
      setKeyStatus('missing');
      return false;
    }
    setKeyStatus('validating');
    try {
      const response = await fetch(`${url.replace(/\/$/, '')}/models`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${key}`
        }
      });
      if (response.status === 401 || response.status === 403) {
        setKeyStatus('invalid');
        return false;
      } else {
        setKeyStatus('valid');
        return true;
      }
    } catch (err) {
      setKeyStatus('invalid');
      return false;
    }
  };

  // --- 初始化与切换工具逻辑 ---
  useEffect(() => {
    const savedApiUrl = localStorage.getItem('apiUrl');
    const savedApiKey = localStorage.getItem('apiKey');
    const savedModel = localStorage.getItem('model');
    const savedContext = localStorage.getItem('globalContext');
    const loadedPrompts = localStorage.getItem('savedPrompts');
    const loadedNovelType = localStorage.getItem('novelType');
    const savedHistory = localStorage.getItem('history');
    const savedDarkMode = localStorage.getItem('isDarkMode');

    if (savedDarkMode === 'true') {
      setIsDarkMode(true);
      document.documentElement.classList.add('dark');
    }
    if (savedHistory) setHistory(JSON.parse(savedHistory));

    if (savedApiUrl) setApiUrl(savedApiUrl);
    if (savedModel) setModel(savedModel);
    if (savedContext) setGlobalContext(savedContext);
    if (loadedPrompts) setSavedPrompts(JSON.parse(loadedPrompts));
    if (loadedNovelType) setNovelType(loadedNovelType);

    if (savedApiKey) {
      setApiKey(savedApiKey);
      validateApiKey(savedApiUrl || 'https://api.yunwu.ai/v1', savedApiKey);
    } else {
      setKeyStatus('missing');
    }
  }, []);

  // 当切换工具时，加载对应的提示词和清空/恢复输入输出
  useEffect(() => {
    const savedPrompt = localStorage.getItem(`systemPrompt_${activeToolId}`);
    setSystemPrompt(savedPrompt || activeTool.defaultPrompt);
    setSelectedPromptId('default');
    
    // 恢复草稿
    const savedDraft = localStorage.getItem(`draft_${activeToolId}`);
    setInputText(savedDraft || '');
    
    setOutputText('');
    setError('');
    // 移动端切换后自动收起侧边栏
    setIsSidebarOpen(false);
  }, [activeToolId]);

  // 自动保存输入草稿
  useEffect(() => {
    if (inputText !== undefined) {
      localStorage.setItem(`draft_${activeToolId}`, inputText);
    }
  }, [inputText, activeToolId]);

  // --- 保存设置 ---
  const saveSettings = () => {
    localStorage.setItem('apiUrl', apiUrl);
    localStorage.setItem('apiKey', apiKey);
    localStorage.setItem('model', model);
    setShowSettings(false);
    validateApiKey(apiUrl, apiKey);
  };

  const saveContext = () => {
    localStorage.setItem('globalContext', globalContext);
    setShowContextModal(false);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(outputText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAppendToContext = () => {
    const newContext = globalContext ? `${globalContext}\n\n---\n\n${outputText}` : outputText;
    setGlobalContext(newContext);
    localStorage.setItem('globalContext', newContext);
    setAddedToContext(true);
    setTimeout(() => setAddedToContext(false), 2000);
  };

  const handleDownload = () => {
    if (!outputText) return;
    const blob = new Blob([outputText], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeTool.name}_生成结果_${new Date().getTime()}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleNextStep = () => {
    const nextToolId = (activeTool as any).nextTool;
    if (nextToolId) {
      const isStoryTool = ['worldview', 'outline', 'character', 'chapterOutline', 'expandChapter'].includes(activeToolId);
      
      if (isStoryTool) {
        // Automatically add to context if not already added
        if (!addedToContext && outputText) {
          const newContext = globalContext 
            ? globalContext + '\n\n---\n\n' + outputText 
            : outputText;
          setGlobalContext(newContext);
          localStorage.setItem('globalContext', newContext);
          setAddedToContext(true);
          setTimeout(() => setAddedToContext(false), 2000);
        }
        
        const nextToolObj = ALL_TOOLS.find(t => t.id === nextToolId);
        // Set a smart prompt for the next step
        setInputText(`请根据设定集中的已有信息，直接生成【${nextToolObj?.name || '内容'}】。如果需要，你可以自行补充合理的细节。`);
        setActiveToolId(nextToolId);
        setOutputText('');
      } else {
        // Old behavior for non-story tools
        setInputText(outputText);
        setActiveToolId(nextToolId);
        setOutputText('');
      }
    }
  };

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsGenerating(false);
    }
  };

  // --- 调用 API 生成 ---
  const handleGenerate = async (isRefine = false) => {
    if (!isRefine && !inputText.trim()) {
      setError('请输入内容');
      return;
    }
    if (isRefine && !refineText.trim()) {
      return;
    }
    if (!apiKey.trim() || keyStatus === 'missing' || keyStatus === 'invalid') {
      setError('API Key 无效或未配置，请前往设置页面进行配置。');
      setShowSettings(true);
      return;
    }

    setIsGenerating(true);
    setError('');
    
    const currentOutput = outputText;
    setOutputText('');

    abortControllerRef.current = new AbortController();

    const isStoryTool = ['worldview', 'character', 'outline', 'chapterOutline', 'expandChapter'].includes(activeToolId);
    
    let typeInstruction = '';
    if (isStoryTool) {
      if (novelType === '男频') typeInstruction = '\n\n【作品定位】：本作是一部男频小说，请在创作时注重爽点设置、节奏明快、力量体系升级、以及男性读者的阅读偏好（如杀伐果断、宏大叙事等）。';
      if (novelType === '女频') typeInstruction = '\n\n【作品定位】：本作是一部女频小说，请在创作时注重情感细腻度、人物羁绊与拉扯、心理描写、以及女性读者的阅读偏好（如宿命感、细腻互动等）。';
    }

    const finalSystemPrompt = (isStoryTool && globalContext.trim())
      ? `【全局故事设定/上下文】\n请在充分理解以下全局设定的基础上完成当前任务：\n${globalContext}\n\n================\n\n【当前任务指令】\n${systemPrompt}${typeInstruction}`
      : `${systemPrompt}${typeInstruction}`;

    let messages = [];
    if (isRefine) {
      messages = [
        { role: 'system', content: finalSystemPrompt },
        { role: 'user', content: `这是我的原始输入：\n${inputText}` },
        { role: 'assistant', content: currentOutput },
        { role: 'user', content: `请根据以下要求，对你刚才生成的内容进行修改，并输出修改后的完整内容：\n${refineText}` }
      ];
    } else {
      messages = [
        { role: 'system', content: finalSystemPrompt },
        { role: 'user', content: inputText }
      ];
    }

    try {
      const response = await fetch(`${apiUrl.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        signal: abortControllerRef.current.signal,
        body: JSON.stringify({
          model: model,
          messages: messages,
          stream: true,
          temperature: 0.7
        })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error?.message || `请求失败: ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder('utf-8');
      let done = false;
      let buffer = '';
      let finalOutputText = '';

      if (reader) {
        while (!done) {
          const { value, done: readerDone } = await reader.read();
          done = readerDone;
          if (value) {
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || ''; // Keep the incomplete line in the buffer

            for (const line of lines) {
              if (line.trim() === '' || line.trim() === 'data: [DONE]') continue;
              if (line.startsWith('data: ')) {
                try {
                  const data = JSON.parse(line.slice(6));
                  if (data.choices && data.choices[0].delta && data.choices[0].delta.content) {
                    const content = data.choices[0].delta.content;
                    finalOutputText += content;
                    setOutputText((prev) => prev + content);
                  }
                } catch (e) {
                  console.error('Error parsing stream chunk', e, line);
                }
              }
            }
          }
        }
      }

      if (finalOutputText.trim()) {
        const newHistoryItem = {
          id: Date.now().toString(),
          toolId: activeToolId,
          input: isRefine ? refineText : inputText,
          output: finalOutputText,
          timestamp: new Date().toISOString(),
          isRefine
        };
        
        setHistory(prev => {
          const newHistory = [newHistoryItem, ...prev];
          localStorage.setItem('history', JSON.stringify(newHistory));
          return newHistory;
        });
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        console.log('Generation stopped by user');
        if (isRefine && !outputText) setOutputText(currentOutput);
        return;
      }
      if (err.message && (err.message.includes('401') || err.message.includes('403'))) {
        setKeyStatus('invalid');
      }
      setError(err.message || '生成失败，请检查网络或 API 配置');
      if (isRefine && !outputText) setOutputText(currentOutput);
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
      if (isRefine && !error) {
        setRefineText('');
      }
    }
  };

  const toggleDarkMode = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    localStorage.setItem('isDarkMode', String(newMode));
    if (newMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const handleExportProject = () => {
    const content = `# 故事设定集\n\n${globalContext}\n\n---\n\n# 创作历史\n\n${history.map(h => `## ${ALL_TOOLS.find(t => t.id === h.toolId)?.name || '未知'} (${new Date(h.timestamp).toLocaleString()})\n\n### 输入\n${h.input}\n\n### 输出\n${h.output}\n\n`).join('---\n\n')}`;
    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `项目导出_${new Date().getTime()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={`min-h-screen flex flex-col font-sans relative transition-colors duration-200 ${isDarkMode ? 'bg-slate-900 text-slate-200' : 'bg-slate-50 text-slate-900'}`}>
      {/* Header */}
      <header className={`${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} border-b px-4 lg:px-6 py-4 flex items-center justify-between sticky top-0 z-20 shadow-sm transition-colors duration-200`}>
        <div className="flex items-center gap-3">
          {!isFocusMode && (
            <button 
              className={`lg:hidden p-2 -ml-2 rounded-lg ${isDarkMode ? 'text-slate-300 hover:bg-slate-700' : 'text-slate-600 hover:bg-slate-100'}`}
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            >
              <Menu className="w-6 h-6" />
            </button>
          )}
          <div className="bg-indigo-600 p-2 rounded-lg hidden sm:block">
            <Wand2 className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className={`text-lg lg:text-xl font-bold tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>AI 创作全能助手</h1>
            <p className={`text-xs font-medium hidden sm:block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Creative Writing Studio</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          <button
            onClick={() => setIsFocusMode(!isFocusMode)}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition-all duration-200 border shadow-sm active:scale-95 ${isFocusMode ? 'text-blue-700 bg-blue-50 border-blue-200 hover:bg-blue-100 hover:shadow dark:bg-blue-900/40 dark:border-blue-700/50 dark:text-blue-300' : 'text-slate-600 bg-white border-slate-200 hover:bg-slate-50 hover:shadow dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700'}`}
            title={isFocusMode ? "退出沉浸模式" : "沉浸模式"}
          >
            {isFocusMode ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            <span className="hidden xl:inline">{isFocusMode ? '退出沉浸' : '沉浸模式'}</span>
          </button>
          <button
            onClick={toggleDarkMode}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition-all duration-200 border shadow-sm active:scale-95 text-slate-600 bg-white border-slate-200 hover:bg-slate-50 hover:shadow dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700`}
            title={isDarkMode ? "切换到日间模式" : "切换到夜间模式"}
          >
            {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setShowHistoryModal(true)}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition-all duration-200 border shadow-sm active:scale-95 text-purple-700 bg-purple-50 border-purple-200 hover:bg-purple-100 hover:shadow dark:bg-purple-900/40 dark:border-purple-700/50 dark:text-purple-300`}
          >
            <History className="w-4 h-4" />
            <span className="hidden md:inline">历史记录</span>
          </button>
          <button
            onClick={handleExportProject}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition-all duration-200 border shadow-sm active:scale-95 text-cyan-700 bg-cyan-50 border-cyan-200 hover:bg-cyan-100 hover:shadow dark:bg-cyan-900/40 dark:border-cyan-700/50 dark:text-cyan-300`}
          >
            <Archive className="w-4 h-4" />
            <span className="hidden lg:inline">导出项目</span>
          </button>
          <button
            onClick={() => {
              setGlobalToolId(activeToolId);
              setGlobalSelectedPromptId('default');
              setGlobalSystemPrompt(activeTool.defaultPrompt);
              setGlobalPromptNameInput('');
              setShowGlobalPromptsModal(true);
            }}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition-all duration-200 border shadow-sm active:scale-95 text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100 hover:shadow dark:bg-emerald-900/40 dark:border-emerald-700/50 dark:text-emerald-300`}
          >
            <Library className="w-4 h-4" />
            <span className="hidden lg:inline">全局指令词库</span>
          </button>
          <button
            onClick={() => setShowPromptModal(true)}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition-all duration-200 border shadow-sm active:scale-95 text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100 hover:shadow dark:bg-emerald-900/40 dark:border-emerald-700/50 dark:text-emerald-300`}
          >
            <MessageSquare className="w-4 h-4" />
            <span className="hidden lg:inline">指令词库</span>
          </button>
          <button
            onClick={() => setShowContextModal(true)}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition-all duration-200 border shadow-sm active:scale-95 text-indigo-700 bg-indigo-50 border-indigo-200 hover:bg-indigo-100 hover:shadow dark:bg-indigo-900/40 dark:border-indigo-700/50 dark:text-indigo-300`}
          >
            <BookOpen className="w-4 h-4" />
            <span className="hidden lg:inline">故事设定集</span>
          </button>
          <button
            onClick={() => setShowSettings(true)}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition-all duration-200 border shadow-sm active:scale-95 text-slate-700 bg-slate-100 border-slate-200 hover:bg-slate-200 hover:shadow dark:bg-slate-700 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-600`}
          >
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">设置</span>
          </button>
        </div>
      </header>

      {/* API Key Status Banner */}
      {keyStatus === 'missing' && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-3 flex items-center justify-between text-amber-800 text-sm z-10 relative shadow-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4.5 h-4.5" />
            <span>您还未配置 API Key，无法使用 AI 生成功能。</span>
          </div>
          <button onClick={() => setShowSettings(true)} className="font-medium underline hover:text-amber-900 whitespace-nowrap ml-4">
            前往配置
          </button>
        </div>
      )}
      {keyStatus === 'invalid' && (
        <div className="bg-red-50 border-b border-red-200 px-4 py-3 flex items-center justify-between text-red-800 text-sm z-10 relative shadow-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4.5 h-4.5" />
            <span>当前配置的 API Key 无效或接口地址无法连通，请检查设置。</span>
          </div>
          <button onClick={() => setShowSettings(true)} className="font-medium underline hover:text-red-900 whitespace-nowrap ml-4">
            前往检查
          </button>
        </div>
      )}

      {/* Main Layout */}
      <div className="flex-1 flex overflow-hidden relative">
        
        {/* Sidebar Navigation */}
        {!isFocusMode && (
          <aside className={`
            absolute lg:static inset-y-0 left-0 z-40 w-64 shrink-0 bg-white border-r border-slate-200 flex flex-col transition-transform duration-300 ease-in-out dark:bg-slate-800 dark:border-slate-700
            ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          `}>
            <div className="flex-1 overflow-y-auto py-4">
              {CATEGORIES.map((category, idx) => (
                <div key={idx} className="mb-6 px-3">
                  <h3 className="px-3 mb-2 text-xs font-bold text-slate-400 uppercase tracking-wider dark:text-slate-500">
                    {category.name}
                  </h3>
                  <div className="space-y-1">
                    {category.tools.map(tool => {
                      const Icon = tool.icon;
                      const isActive = activeToolId === tool.id;
                      return (
                        <button
                          key={tool.id}
                          onClick={() => setActiveToolId(tool.id)}
                          className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                            isActive 
                              ? 'bg-indigo-50 text-indigo-700 shadow-sm border border-indigo-100 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-800/50' 
                              : 'text-slate-600 border border-transparent hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200'
                          }`}
                        >
                          <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'}`} />
                          {tool.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </aside>
        )}

        {/* Overlay for mobile sidebar */}
        {isSidebarOpen && (
          <div 
            className="absolute inset-0 bg-slate-900/20 z-30 lg:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        {/* Content Area */}
        <main className="flex-1 flex flex-col lg:flex-row overflow-hidden bg-slate-50 dark:bg-slate-900">
          {/* Left Panel: Input */}
          <div className="w-full lg:w-1/3 flex flex-col border-r border-slate-200 bg-white z-0 dark:bg-slate-800 dark:border-slate-700">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/50 dark:border-slate-700">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                <h2 className="font-semibold text-slate-700 text-sm dark:text-slate-200">输入内容 ({activeTool.name})</h2>
              </div>
              <button 
                onClick={() => {
                  setInputText('');
                  localStorage.removeItem(`draft_${activeToolId}`);
                }}
                className="text-xs text-slate-500 hover:text-slate-700 font-medium px-2 py-1 rounded hover:bg-slate-200 transition-colors dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-700"
              >
                清空
              </button>
            </div>
            <div className="flex-1 p-5 flex flex-col gap-5 overflow-y-auto">
              {['worldview', 'character', 'outline', 'chapterOutline', 'expandChapter'].includes(activeToolId) && (
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-2 dark:text-slate-400">作品频道 (Audience)</label>
                  <div className="flex gap-2">
                    {['通用', '男频', '女频'].map(type => (
                      <button
                        key={type}
                        onClick={() => setNovelType(type)}
                        className={`flex-1 py-2 text-xs font-medium rounded-full transition-all duration-200 ${
                          novelType === type
                            ? 'bg-indigo-100 text-indigo-700 border border-indigo-200 shadow-sm dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-700/50'
                            : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700 dark:hover:bg-slate-700'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <textarea
                className="flex-1 w-full resize-none rounded-2xl border border-slate-200 p-5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-slate-50/50 shadow-inner dark:bg-slate-900/50 dark:border-slate-700 dark:text-slate-200 dark:focus:border-indigo-500"
                placeholder={activeTool.placeholder}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
              />
              {error && (
                <div className="text-red-500 text-sm bg-red-50 p-4 rounded-xl border border-red-100 dark:bg-red-900/20 dark:border-red-900/50 dark:text-red-400">
                  {error}
                </div>
              )}
              {isGenerating ? (
                <button
                  onClick={handleStopGeneration}
                  className="w-full py-3.5 px-4 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-medium rounded-full flex items-center justify-center gap-2 transition-all shadow-sm active:scale-[0.98] dark:bg-red-900/20 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-900/40"
                >
                  <Square className="w-4 h-4 fill-current" />
                  停止生成
                </button>
              ) : (
                <button
                  onClick={() => handleGenerate(false)}
                  disabled={!inputText.trim()}
                  className="w-full py-3.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-medium rounded-full flex items-center justify-center gap-2 transition-all shadow-sm active:scale-[0.98] dark:disabled:bg-indigo-800"
                >
                  <activeTool.icon className="w-5 h-5" />
                  开始生成
                </button>
              )}
            </div>
          </div>

          {/* Right Panel: Output */}
          <div className="w-full lg:w-2/3 flex flex-col bg-slate-50 h-[50vh] lg:h-auto overflow-hidden dark:bg-slate-900">
            <div className="p-4 border-b border-slate-200 bg-white flex items-center gap-2 shadow-sm z-10 dark:bg-slate-800 dark:border-slate-700">
              <AlignLeft className="w-4 h-4 text-slate-400 dark:text-slate-500" />
              <h2 className="font-semibold text-slate-700 text-sm dark:text-slate-200">生成结果 (Output)</h2>
            </div>
            <div className="flex-1 overflow-y-auto p-4 lg:p-8">
              {outputText ? (
                <div className="max-w-4xl w-full mx-auto flex flex-col gap-5">
                  <div className="flex justify-end gap-2 flex-wrap">
                    <button 
                      onClick={() => handleGenerate(false)}
                      disabled={isGenerating}
                      className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-full transition-colors shadow-sm disabled:opacity-50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
                      重新生成
                    </button>
                    <button 
                      onClick={handleCopy}
                      className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-full transition-colors shadow-sm dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-green-600 dark:text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? '已复制' : '复制结果'}
                    </button>
                    <button 
                      onClick={handleDownload}
                      className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-full transition-colors shadow-sm dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      <Download className="w-3.5 h-3.5" />
                      下载结果
                    </button>
                    {['worldview', 'character', 'outline', 'chapterOutline', 'expandChapter'].includes(activeToolId) && (
                      <button 
                        onClick={handleAppendToContext}
                        className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-full transition-colors shadow-sm dark:bg-indigo-900/40 dark:border-indigo-700/50 dark:text-indigo-300 dark:hover:bg-indigo-900/60"
                      >
                        {addedToContext ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                        {addedToContext ? '已存入设定集' : '追加到设定集'}
                      </button>
                    )}
                    {(activeTool as any).nextTool && (
                      <button 
                        onClick={handleNextStep}
                        className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-full transition-colors shadow-sm"
                      >
                        下一步: {ALL_TOOLS.find(t => t.id === (activeTool as any).nextTool)?.name}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="markdown-body bg-white p-6 lg:p-10 rounded-3xl shadow-sm border border-slate-200 break-words overflow-x-auto dark:bg-slate-800 dark:border-slate-700">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {outputText}
                    </ReactMarkdown>
                  </div>
                  <div className="flex justify-between items-center text-xs text-slate-400 px-4 dark:text-slate-500">
                    <span>字数: {outputText.length} 字</span>
                    <span>预估 Token: {Math.ceil(outputText.length * 1.5)}</span>
                  </div>

                  {/* 微调面板 */}
                  <div className="mt-2 flex flex-col sm:flex-row gap-4 items-end bg-indigo-50/50 p-5 rounded-2xl border border-indigo-100 dark:bg-indigo-900/10 dark:border-indigo-900/30">
                    <div className="flex-1 w-full">
                      <label className="block text-xs font-medium text-indigo-800 mb-2 flex items-center gap-1.5 dark:text-indigo-300">
                        <Sparkles className="w-4 h-4" />
                        对结果不满意？进行局部微调
                      </label>
                      <textarea
                        className="w-full resize-none rounded-xl border border-indigo-200 p-4 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white dark:bg-slate-800 dark:border-indigo-800/50 dark:text-slate-200 dark:focus:border-indigo-500"
                        rows={2}
                        placeholder="例如：把第二段的环境描写改得更阴森一点..."
                        value={refineText}
                        onChange={(e) => setRefineText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                            handleGenerate(true);
                          }
                        }}
                      />
                    </div>
                    <button
                      onClick={() => handleGenerate(true)}
                      disabled={isGenerating || !refineText.trim()}
                      className="w-full sm:w-auto px-6 py-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-medium rounded-xl flex items-center justify-center gap-2 transition-all shadow-sm active:scale-95 dark:disabled:bg-indigo-800"
                    >
                      {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                      微调生成
                    </button>
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-5 dark:text-slate-500">
                  <div className="w-20 h-20 rounded-3xl bg-slate-100 flex items-center justify-center border border-slate-200 shadow-sm dark:bg-slate-800 dark:border-slate-700">
                    <activeTool.icon className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                  </div>
                  <p className="text-sm font-medium">在左侧输入内容，点击生成获取结果</p>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <Settings className="w-5 h-5 text-indigo-600" />
                全局设置与储存
              </h2>
              <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-slate-600 p-1 rounded-md hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              <div className="flex flex-col gap-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">接口地址 (API Base URL)</label>
                    <input 
                      type="text" 
                      value={apiUrl}
                      onChange={(e) => setApiUrl(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                      placeholder="https://api.yunwu.ai/v1"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">模型名称 (Model)</label>
                    <input 
                      type="text" 
                      value={model}
                      onChange={(e) => setModel(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                      placeholder="gpt-4o 或 gemini-1.5-pro"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-sm font-medium text-slate-700">API Key</label>
                    <button 
                      onClick={() => validateApiKey(apiUrl, apiKey)}
                      disabled={keyStatus === 'validating' || !apiKey.trim()}
                      className="text-xs text-indigo-600 hover:text-indigo-700 font-medium disabled:text-slate-400 transition-colors"
                    >
                      测试连接
                    </button>
                  </div>
                  <input 
                    type="password" 
                    value={apiKey}
                    onChange={(e) => {
                      setApiKey(e.target.value);
                      setKeyStatus('idle');
                    }}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 outline-none transition-colors ${
                      keyStatus === 'invalid' ? 'border-red-300 focus:ring-red-500 focus:border-red-500' : 
                      keyStatus === 'valid' ? 'border-green-300 focus:ring-green-500 focus:border-green-500' :
                      'border-slate-300 focus:ring-indigo-500 focus:border-indigo-500'
                    }`}
                    placeholder="sk-..."
                  />
                  {keyStatus === 'validating' && <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin"/> 正在验证...</p>}
                  {keyStatus === 'valid' && <p className="text-xs text-green-600 mt-1.5 flex items-center gap-1"><Check className="w-3 h-3"/> API Key 验证通过</p>}
                  {keyStatus === 'invalid' && <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1"><AlertCircle className="w-3 h-3"/> API Key 无效或接口无法连通</p>}
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-slate-100 bg-slate-50 rounded-b-2xl flex justify-end gap-3">
              <button 
                onClick={() => setShowSettings(false)}
                className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-200 bg-slate-100 rounded-lg transition-colors"
              >
                关闭
              </button>
              <button 
                onClick={saveSettings}
                className="px-4 py-2 bg-indigo-600 text-white font-medium hover:bg-indigo-700 rounded-lg transition-colors flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                保存设置
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Prompts Modal */}
      {showGlobalPromptsModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-5xl flex flex-col h-[85vh]">
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                  <Library className="w-5 h-5 text-emerald-600" />
                  全局指令词库
                </h2>
                <p className="text-xs text-slate-500 mt-1">管理所有工具的系统提示词。</p>
              </div>
              <button onClick={() => setShowGlobalPromptsModal(false)} className="text-slate-400 hover:text-slate-600 p-1 rounded-md hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="flex flex-1 overflow-hidden">
              {/* Left sidebar: Tool list */}
              <div className="w-64 border-r border-slate-200 bg-slate-50 overflow-y-auto py-4">
                {CATEGORIES.map((category, idx) => (
                  <div key={idx} className="mb-6 px-3">
                    <h3 className="px-3 mb-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
                      {category.name}
                    </h3>
                    <div className="space-y-1">
                      {category.tools.map(tool => {
                        const Icon = tool.icon;
                        const isActive = globalToolId === tool.id;
                        return (
                          <button
                            key={tool.id}
                            onClick={() => {
                               setGlobalToolId(tool.id);
                               setGlobalSelectedPromptId('default');
                               setGlobalPromptNameInput('');
                               setGlobalSystemPrompt(tool.defaultPrompt);
                            }}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                              isActive 
                                ? 'bg-amber-100 text-amber-700' 
                                : 'text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                            }`}
                          >
                            <Icon className={`w-4 h-4 ${isActive ? 'text-amber-600' : 'text-slate-400'}`} />
                            {tool.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Right content: Prompts for selected tool */}
              <div className="flex-1 flex flex-col overflow-y-auto p-6 bg-white">
                {(() => {
                  const currentGlobalTool = ALL_TOOLS.find(t => t.id === globalToolId) || ALL_TOOLS[0];
                  return (
                    <div className="flex flex-col gap-4 h-full">
                      <div className="flex gap-2">
                        <select 
                          value={globalSelectedPromptId}
                          className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none focus:border-amber-500 bg-white"
                          onChange={(e) => {
                            const val = e.target.value;
                            setGlobalSelectedPromptId(val);
                            if (val === 'default') {
                              setGlobalSystemPrompt(currentGlobalTool.defaultPrompt);
                              setGlobalPromptNameInput('');
                              localStorage.setItem(`systemPrompt_${globalToolId}`, currentGlobalTool.defaultPrompt);
                              if (globalToolId === activeToolId) {
                                setSystemPrompt(currentGlobalTool.defaultPrompt);
                                setSelectedPromptId('default');
                              }
                            } else {
                              const p = savedPrompts[globalToolId]?.find(p => p.id === val);
                              if (p) {
                                setGlobalSystemPrompt(p.content);
                                setGlobalPromptNameInput(p.name);
                                localStorage.setItem(`systemPrompt_${globalToolId}`, p.content);
                                if (globalToolId === activeToolId) {
                                  setSystemPrompt(p.content);
                                  setSelectedPromptId(p.id);
                                }
                              }
                            }
                          }}
                        >
                          <option value="default">默认指令词</option>
                          {savedPrompts[globalToolId]?.map(p => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                          ))}
                        </select>
                        <button 
                          onClick={() => {
                            const newPrompt = { id: Date.now().toString(), name: '新建指令词', content: globalSystemPrompt };
                            const updated = { ...savedPrompts, [globalToolId]: [...(savedPrompts[globalToolId] || []), newPrompt] };
                            setSavedPrompts(updated);
                            localStorage.setItem('savedPrompts', JSON.stringify(updated));
                            setGlobalSelectedPromptId(newPrompt.id);
                            setGlobalPromptNameInput(newPrompt.name);
                            if (globalToolId === activeToolId) {
                              setSelectedPromptId(newPrompt.id);
                              setPromptNameInput(newPrompt.name);
                            }
                          }}
                          title="添加新指令词"
                          className="px-3 py-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center justify-center"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                        {globalSelectedPromptId !== 'default' && (
                          <button 
                            onClick={() => {
                              if (deleteConfirmId === globalSelectedPromptId) {
                                const updated = { ...savedPrompts, [globalToolId]: savedPrompts[globalToolId].filter(p => p.id !== globalSelectedPromptId) };
                                setSavedPrompts(updated);
                                localStorage.setItem('savedPrompts', JSON.stringify(updated));
                                setGlobalSelectedPromptId('default');
                                setGlobalSystemPrompt(currentGlobalTool.defaultPrompt);
                                setGlobalPromptNameInput('');
                                localStorage.setItem(`systemPrompt_${globalToolId}`, currentGlobalTool.defaultPrompt);
                                if (globalToolId === activeToolId) {
                                  setSystemPrompt(currentGlobalTool.defaultPrompt);
                                  setSelectedPromptId('default');
                                }
                                setDeleteConfirmId(null);
                              } else {
                                setDeleteConfirmId(globalSelectedPromptId);
                                setTimeout(() => setDeleteConfirmId(null), 3000);
                              }
                            }}
                            className="px-4 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors whitespace-nowrap"
                          >
                            {deleteConfirmId === globalSelectedPromptId ? '确认删除' : '删除'}
                          </button>
                        )}
                      </div>

                      {globalSelectedPromptId !== 'default' && (
                        <div className="flex items-center gap-2 mt-1">
                          <input 
                            type="text" 
                            placeholder="指令名称..."
                            value={globalPromptNameInput}
                            onChange={e => setGlobalPromptNameInput(e.target.value)}
                            className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:border-amber-500"
                          />
                          <button 
                            onClick={() => {
                              if (!globalPromptNameInput.trim()) return;
                              const updatedPrompts = (savedPrompts[globalToolId] || []).map(p => 
                                p.id === globalSelectedPromptId ? { ...p, name: globalPromptNameInput, content: globalSystemPrompt } : p
                              );
                              const updated = { ...savedPrompts, [globalToolId]: updatedPrompts };
                              setSavedPrompts(updated);
                              localStorage.setItem('savedPrompts', JSON.stringify(updated));
                              if (globalToolId === activeToolId && selectedPromptId === globalSelectedPromptId) {
                                setPromptNameInput(globalPromptNameInput);
                              }
                            }}
                            className="px-6 py-2 bg-amber-600 text-white text-sm font-medium rounded-lg hover:bg-amber-700 whitespace-nowrap shadow-sm"
                          >
                            保存
                          </button>
                        </div>
                      )}

                      <textarea 
                        value={globalSystemPrompt}
                        onChange={(e) => {
                          setGlobalSystemPrompt(e.target.value);
                          localStorage.setItem(`systemPrompt_${globalToolId}`, e.target.value);
                          if (globalToolId === activeToolId) {
                            setSystemPrompt(e.target.value);
                          }
                        }}
                        className="flex-1 w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none resize-none text-sm font-mono leading-relaxed bg-slate-50 mt-2"
                        placeholder="在这里编辑指令词..."
                      />
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Context Modal */}
      {showContextModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-indigo-600" />
                  全局故事设定集 (Story Bible)
                </h2>
                <p className="text-xs text-slate-500 mt-1">这里的内容会在您进行小说创作时，自动作为背景知识发送给 AI，保持故事连贯性。</p>
              </div>
              <button onClick={() => setShowContextModal(false)} className="text-slate-400 hover:text-slate-600 p-1 rounded-md hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 flex flex-col">
              <textarea 
                value={globalContext}
                onChange={(e) => setGlobalContext(e.target.value)}
                placeholder="在此输入或粘贴您的世界观、人物设定、大纲等核心信息...&#10;&#10;您也可以在生成结果后，点击【追加到设定集】按钮自动存入此处。"
                className="w-full flex-1 min-h-[300px] px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none resize-y text-sm leading-relaxed"
              />
            </div>

            <div className="p-6 border-t border-slate-100 bg-slate-50 rounded-b-2xl flex justify-between items-center gap-3">
              <button 
                onClick={() => {
                  if (confirmClearContext) {
                    setGlobalContext('');
                    setConfirmClearContext(false);
                  } else {
                    setConfirmClearContext(true);
                    setTimeout(() => setConfirmClearContext(false), 3000);
                  }
                }}
                className="px-4 py-2 text-red-600 font-medium hover:bg-red-50 rounded-lg transition-colors text-sm"
              >
                {confirmClearContext ? '确认清空' : '清空设定'}
              </button>
              <div className="flex gap-3">
                <button 
                  onClick={() => setShowContextModal(false)}
                  className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-200 bg-slate-100 rounded-lg transition-colors"
                >
                  取消
                </button>
                <button 
                  onClick={saveContext}
                  className="px-4 py-2 bg-indigo-600 text-white font-medium hover:bg-indigo-700 rounded-lg transition-colors flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  保存设定
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Prompt Modal */}
      {showPromptModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-emerald-600" />
                  指令词配置库 ({activeTool.name})
                </h2>
                <p className="text-xs text-slate-500 mt-1">管理和切换当前工具的系统提示词。</p>
              </div>
              <button onClick={() => setShowPromptModal(false)} className="text-slate-400 hover:text-slate-600 p-1 rounded-md hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-4">
              <div className="flex gap-2">
                <select 
                  value={selectedPromptId}
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm outline-none focus:border-indigo-500 bg-white"
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedPromptId(val);
                    if (val === 'default') {
                      setSystemPrompt(activeTool.defaultPrompt);
                      setPromptNameInput('');
                      localStorage.setItem(`systemPrompt_${activeToolId}`, activeTool.defaultPrompt);
                    } else {
                      const p = savedPrompts[activeToolId]?.find(p => p.id === val);
                      if (p) {
                        setSystemPrompt(p.content);
                        setPromptNameInput(p.name);
                        localStorage.setItem(`systemPrompt_${activeToolId}`, p.content);
                      }
                    }
                  }}
                >
                  <option value="default">默认指令词</option>
                  {savedPrompts[activeToolId]?.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                <button 
                  onClick={() => {
                    const newPrompt = { id: Date.now().toString(), name: '新建指令词', content: systemPrompt };
                    const updated = { ...savedPrompts, [activeToolId]: [...(savedPrompts[activeToolId] || []), newPrompt] };
                    setSavedPrompts(updated);
                    localStorage.setItem('savedPrompts', JSON.stringify(updated));
                    setSelectedPromptId(newPrompt.id);
                    setPromptNameInput(newPrompt.name);
                  }}
                  title="添加新指令词"
                  className="px-3 py-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center justify-center"
                >
                  <Plus className="w-4 h-4" />
                </button>
                {selectedPromptId !== 'default' && (
                  <button 
                    onClick={() => {
                      if (deleteConfirmId === selectedPromptId) {
                        const updated = { ...savedPrompts, [activeToolId]: savedPrompts[activeToolId].filter(p => p.id !== selectedPromptId) };
                        setSavedPrompts(updated);
                        localStorage.setItem('savedPrompts', JSON.stringify(updated));
                        setSelectedPromptId('default');
                        setSystemPrompt(activeTool.defaultPrompt);
                        setPromptNameInput('');
                        localStorage.setItem(`systemPrompt_${activeToolId}`, activeTool.defaultPrompt);
                        setDeleteConfirmId(null);
                      } else {
                        setDeleteConfirmId(selectedPromptId);
                        setTimeout(() => setDeleteConfirmId(null), 3000);
                      }
                    }}
                    className="px-4 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors whitespace-nowrap"
                  >
                    {deleteConfirmId === selectedPromptId ? '确认删除' : '删除'}
                  </button>
                )}
              </div>

              {selectedPromptId !== 'default' && (
                <div className="flex items-center gap-2 mt-1">
                  <input 
                    type="text" 
                    placeholder="指令名称..."
                    value={promptNameInput}
                    onChange={e => setPromptNameInput(e.target.value)}
                    className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:border-indigo-500"
                  />
                  <button 
                    onClick={() => {
                      if (!promptNameInput.trim()) return;
                      const updatedPrompts = (savedPrompts[activeToolId] || []).map(p => 
                        p.id === selectedPromptId ? { ...p, name: promptNameInput, content: systemPrompt } : p
                      );
                      const updated = { ...savedPrompts, [activeToolId]: updatedPrompts };
                      setSavedPrompts(updated);
                      localStorage.setItem('savedPrompts', JSON.stringify(updated));
                    }}
                    className="px-6 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 whitespace-nowrap shadow-sm"
                  >
                    保存
                  </button>
                </div>
              )}

              <textarea 
                value={systemPrompt}
                onChange={(e) => {
                  setSystemPrompt(e.target.value);
                  localStorage.setItem(`systemPrompt_${activeToolId}`, e.target.value);
                }}
                className="w-full min-h-[200px] px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none resize-y text-sm font-mono leading-relaxed bg-slate-50 mt-2"
                placeholder="在这里编辑指令词..."
              />
            </div>

            <div className="p-6 border-t border-slate-100 bg-slate-50 rounded-b-2xl flex justify-end">
              <button 
                onClick={() => setShowPromptModal(false)}
                className="px-6 py-2 bg-slate-800 text-white font-medium hover:bg-slate-900 rounded-lg transition-colors"
              >
                完成
              </button>
            </div>
          </div>
        </div>
      )}
      {/* History Modal */}
      {showHistoryModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 sm:p-6">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200 dark:bg-slate-800 dark:border-slate-700 border border-transparent">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/50 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <div className="bg-purple-100 p-2 rounded-lg dark:bg-purple-900/50">
                  <History className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">历史记录与草稿箱</h2>
                  <p className="text-sm text-slate-500 mt-0.5 dark:text-slate-400">查看和恢复之前的生成结果</p>
                </div>
              </div>
              <button 
                onClick={() => setShowHistoryModal(false)}
                className="p-2 text-slate-400 hover:bg-slate-100 rounded-full transition-colors dark:hover:bg-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 bg-slate-50/30 dark:bg-slate-900/30">
              {history.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-slate-400 py-12">
                  <Archive className="w-12 h-12 mb-4 opacity-20" />
                  <p>暂无历史记录，开始您的第一次创作吧！</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {history.map((item) => {
                    const tool = ALL_TOOLS.find(t => t.id === item.toolId);
                    return (
                      <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow dark:bg-slate-800 dark:border-slate-700">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-1 bg-slate-100 text-slate-600 text-xs font-medium rounded-md dark:bg-slate-700 dark:text-slate-300">
                              {tool?.name || '未知工具'}
                            </span>
                            <span className="text-xs text-slate-400">
                              {new Date(item.timestamp).toLocaleString()}
                            </span>
                            {item.isRefine && (
                              <span className="px-2.5 py-1 bg-indigo-50 text-indigo-600 text-xs font-medium rounded-md dark:bg-indigo-900/30 dark:text-indigo-400">
                                局部微调
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => {
                                setActiveToolId(item.toolId);
                                setInputText(item.input);
                                setOutputText(item.output);
                                setShowHistoryModal(false);
                              }}
                              className="px-3 py-1.5 text-xs font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-md transition-colors dark:bg-indigo-900/30 dark:text-indigo-400 dark:hover:bg-indigo-900/50"
                            >
                              恢复此版本
                            </button>
                            <button
                              onClick={() => {
                                const newHistory = history.filter(h => h.id !== item.id);
                                setHistory(newHistory);
                                localStorage.setItem('history', JSON.stringify(newHistory));
                              }}
                              className="p-1.5 text-red-400 hover:bg-red-50 hover:text-red-600 rounded-md transition-colors dark:hover:bg-red-900/30"
                              title="删除此记录"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 dark:bg-slate-900/50 dark:border-slate-700/50">
                            <p className="text-xs font-semibold text-slate-500 mb-2 dark:text-slate-400">输入内容</p>
                            <p className="text-sm text-slate-700 line-clamp-3 whitespace-pre-wrap dark:text-slate-300">{item.input}</p>
                          </div>
                          <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 dark:bg-slate-900/50 dark:border-slate-700/50">
                            <p className="text-xs font-semibold text-slate-500 mb-2 dark:text-slate-400">生成结果</p>
                            <p className="text-sm text-slate-700 line-clamp-3 whitespace-pre-wrap dark:text-slate-300">{item.output}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            
            <div className="p-6 border-t border-slate-100 bg-slate-50 rounded-b-2xl flex justify-between items-center dark:bg-slate-800/50 dark:border-slate-700">
              <button
                onClick={() => {
                  if (confirm('确定要清空所有历史记录吗？此操作不可恢复。')) {
                    setHistory([]);
                    localStorage.removeItem('history');
                  }
                }}
                className="px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors font-medium dark:hover:bg-red-900/30"
                disabled={history.length === 0}
              >
                清空所有记录
              </button>
              <button 
                onClick={() => setShowHistoryModal(false)}
                className="px-6 py-2 bg-slate-800 text-white font-medium hover:bg-slate-900 rounded-lg transition-colors dark:bg-slate-700 dark:hover:bg-slate-600"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
