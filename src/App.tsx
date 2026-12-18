import { useEffect, useRef, useState } from 'react';
import { AnalysisWorkspace } from './components/AnalysisWorkspace';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { LandingSection } from './components/LandingSection';
import { ResultsView } from './components/ResultsView';
import type { AppScreen, EyeAnalysisResult } from './types/eyeAnalysis';
import { sanitizeAnalysisPayload, stripDataUrlPrefix } from './utils/analysisHelpers';

export default function App() {
  const [activeScreen, setActiveScreen] = useState<AppScreen>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return 'workspace';
      }
    }
    return 'landing';
  });

  const [selectedImageUrl, setSelectedImageUrl] = useState<string | null>(null);
  const [selectedImageLabel, setSelectedImageLabel] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<EyeAnalysisResult | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    document.documentElement.dir = 'rtl';
    document.documentElement.lang = 'ar';
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const cancelInFlightAnalysis = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setIsAnalyzing(false);
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateLanding = (sectionId?: string) => {
    cancelInFlightAnalysis();
    setActiveScreen('landing');
    if (sectionId) {
      requestAnimationFrame(() => {
        setTimeout(() => {
          const el = document.getElementById(sectionId);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth' });
          }
        }, 60);
      });
    } else {
      scrollToTop();
    }
  };

  const handleStartScreening = () => {
    cancelInFlightAnalysis();
    setErrorMessage(null);
    setActiveScreen('workspace');
    scrollToTop();
  };

  const handleSelectImage = (dataUrl: string, label: string) => {
    setSelectedImageUrl(dataUrl);
    setSelectedImageLabel(label);
    setAnalysisResult(null);
    setErrorMessage(null);
  };

  const handleResetImage = () => {
    cancelInFlightAnalysis();
    setSelectedImageUrl(null);
    setSelectedImageLabel(null);
    setAnalysisResult(null);
    setErrorMessage(null);
  };

  const handleStartNewCheck = () => {
    cancelInFlightAnalysis();
    setSelectedImageUrl(null);
    setSelectedImageLabel(null);
    setAnalysisResult(null);
    setErrorMessage(null);
    setActiveScreen('workspace');
    scrollToTop();
  };

  const handleRunAnalysis = async () => {
    if (!selectedImageUrl || isAnalyzing) return;

    const extracted = stripDataUrlPrefix(selectedImageUrl);
    if (!extracted) {
      setErrorMessage(
        'تعذر قراءة تنسيق الصورة المختارة. يرجى اختيار صورة صالحة بصيغة JPG أو PNG أو WebP.'
      );
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsAnalyzing(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/analyze-eye', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          imageBase64: extracted.base64,
          mimeType: extracted.mimeType,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        result?: unknown;
        error?: string;
      };

      if (!response.ok || !payload.result) {
        throw new Error(
          payload.error ||
            'تعذر إتمام تحليل الصورة في الوقت الحالي. يرجى التحقق من وضوح الصورة والمحاولة مرة أخرى.'
        );
      }

      const sanitized = sanitizeAnalysisPayload(payload.result);
      setAnalysisResult(sanitized);
      setActiveScreen('results');
      scrollToTop();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const msg =
        err instanceof Error
          ? err.message
          : 'حدث خطأ غير متوقع أثناء التحليل. يرجى المحاولة مرة أخرى.';
      setErrorMessage(msg);
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setIsAnalyzing(false);
      }
    }
  };

  return (
    <div
      dir="rtl"
      data-screen={activeScreen}
      className="flex min-h-screen flex-col bg-slate-50 text-slate-900"
    >
      <Header
        activeScreen={activeScreen}
        onNavigateLanding={handleNavigateLanding}
        onStartScreening={handleStartScreening}
      />

      <div className="flex-1">
        {activeScreen === 'landing' && (
          <LandingSection onStartScreening={handleStartScreening} />
        )}

        {activeScreen === 'workspace' && (
          <AnalysisWorkspace
            selectedImageUrl={selectedImageUrl}
            selectedImageLabel={selectedImageLabel}
            isAnalyzing={isAnalyzing}
            errorMessage={errorMessage}
            onSelectImage={handleSelectImage}
            onResetImage={handleResetImage}
            onRunAnalysis={handleRunAnalysis}
            onBackToLanding={() => handleNavigateLanding()}
          />
        )}

        {activeScreen === 'results' && selectedImageUrl && analysisResult && (
          <ResultsView
            imageUrl={selectedImageUrl}
            result={analysisResult}
            onStartNewCheck={handleStartNewCheck}
          />
        )}
      </div>

      <Footer
        onStartScreening={handleStartScreening}
        onNavigateLanding={handleNavigateLanding}
      />
    </div>
  );
}
