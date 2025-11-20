/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect, useRef } from 'react';
import { Hero } from './components/Hero';
import { InputArea } from './components/InputArea';
import { LivePreview } from './components/LivePreview';
import { CreationHistory, Creation } from './components/CreationHistory';
import { bringToLife, refineArtifact } from './services/gemini';
import { ArrowUpTrayIcon, SunIcon, MoonIcon } from '@heroicons/react/24/solid';

const App: React.FC = () => {
  const [activeCreation, setActiveCreation] = useState<Creation | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [history, setHistory] = useState<Creation[]>([]);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme');
      if (saved === 'light' || saved === 'dark') return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'dark';
  });
  
  const importInputRef = useRef<HTMLInputElement>(null);

  // Theme Effect
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  // Load history from local storage or fetch examples on mount
  useEffect(() => {
    const initHistory = async () => {
      const saved = localStorage.getItem('gemini_app_history');
      let loadedHistory: Creation[] = [];

      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          loadedHistory = parsed.map((item: any) => ({
              ...item,
              timestamp: new Date(item.timestamp)
          }));
        } catch (e) {
          console.error("Failed to load history", e);
        }
      }

      if (loadedHistory.length > 0) {
        setHistory(loadedHistory);
      } else {
        // If no history (new user or cleared), load examples
        try {
           const exampleUrls = [
               'https://storage.googleapis.com/sideprojects-asronline/bringanythingtolife/vibecode-blog.json',
               'https://storage.googleapis.com/sideprojects-asronline/bringanythingtolife/cassette.json',
               'https://storage.googleapis.com/sideprojects-asronline/bringanythingtolife/chess.json'
           ];

           const examples = await Promise.all(exampleUrls.map(async (url) => {
               const res = await fetch(url);
               if (!res.ok) return null;
               const data = await res.json();
               return {
                   ...data,
                   timestamp: new Date(data.timestamp || Date.now()),
                   id: data.id || crypto.randomUUID()
               };
           }));
           
           const validExamples = examples.filter((e): e is Creation => e !== null);
           setHistory(validExamples);
        } catch (e) {
            console.error("Failed to load examples", e);
        }
      }
    };

    initHistory();
  }, []);

  // Save history with smart cleanup for QuotaExceededError
  useEffect(() => {
    const saveToLocalStorage = (data: Creation[]) => {
      try {
        localStorage.setItem('gemini_app_history', JSON.stringify(data));
      } catch (e: any) {
        // Check for QuotaExceededError
        if (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014) {
            if (data.length === 0) {
              // If we've deleted everything, clear storage
              localStorage.removeItem('gemini_app_history');
              return;
            };

            console.warn("Storage quota exceeded. Optimizing history storage...");
            
            // Clone data to avoid mutating state
            let optimizedData = [...data];

            // Strategy 1: Strip 'originalImage' from older items (index 1 to end)
            // We preserve the image of the most recent item (index 0) if possible
            let strippedSomething = false;
            for (let i = optimizedData.length - 1; i > 0; i--) {
                if (optimizedData[i].originalImage) {
                    // Create a shallow copy of the item without the image
                    const { originalImage, ...rest } = optimizedData[i];
                    optimizedData[i] = { ...rest, originalImage: undefined } as Creation;
                    strippedSomething = true;
                    
                    // Try saving after each strip to maximize data retention
                    try {
                        localStorage.setItem('gemini_app_history', JSON.stringify(optimizedData));
                        console.log(`Storage recovered by removing image from item ${i}`);
                        return;
                    } catch (retryErr) {
                        continue; // Still full, keep stripping
                    }
                }
            }

            // Strategy 2: If still full, start dropping oldest items
            while (optimizedData.length > 1) {
                optimizedData.pop(); // Remove oldest
                try {
                    localStorage.setItem('gemini_app_history', JSON.stringify(optimizedData));
                    console.log(`Storage recovered by truncating history to ${optimizedData.length} items`);
                    return;
                } catch (retryErr) {
                    continue;
                }
            }

            console.error("Unable to save history even after optimization.");
        } else {
            console.error("Error saving history:", e);
        }
      }
    };

    saveToLocalStorage(history);
  }, [history]);

  // Helper to convert file to base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          // Remove the data URL prefix (e.g., "data:image/jpeg;base64,")
          const base64 = reader.result.split(',')[1];
          resolve(base64);
        } else {
          reject(new Error('Failed to convert file to base64'));
        }
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const handleGenerate = async (promptText: string, file?: File) => {
    setIsGenerating(true);
    // Clear active creation to show loading state
    setActiveCreation(null);

    try {
      let imageBase64: string | undefined;
      let mimeType: string | undefined;

      if (file) {
        imageBase64 = await fileToBase64(file);
        mimeType = file.type.toLowerCase();
      }

      const html = await bringToLife(promptText, imageBase64, mimeType);
      
      if (html) {
        const newCreation: Creation = {
          id: crypto.randomUUID(),
          name: file ? file.name : 'New Creation',
          html: html,
          // Store the full data URL for easy display
          originalImage: imageBase64 && mimeType ? `data:${mimeType};base64,${imageBase64}` : undefined,
          timestamp: new Date(),
        };
        setActiveCreation(newCreation);
        setHistory(prev => [newCreation, ...prev]);
      }

    } catch (error) {
      console.error("Failed to generate:", error);
      alert("Something went wrong while bringing your file to life. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRefine = async (prompt: string) => {
    if (!activeCreation) return;
    
    setIsGenerating(true);
    
    try {
        const newHtml = await refineArtifact(activeCreation.html, prompt);
        
        if (newHtml) {
            const newCreation: Creation = {
                id: crypto.randomUUID(),
                name: `${activeCreation.name} (Refined)`,
                html: newHtml,
                originalImage: activeCreation.originalImage,
                timestamp: new Date()
            };
            setActiveCreation(newCreation);
            setHistory(prev => [newCreation, ...prev]);
        }
    } catch (error) {
        console.error("Failed to refine:", error);
        alert("Failed to update the creation. Please try again.");
    } finally {
        setIsGenerating(false);
    }
  };

  const handleReset = () => {
    setActiveCreation(null);
    setIsGenerating(false);
  };

  const handleSelectCreation = (creation: Creation) => {
    setActiveCreation(creation);
  };

  const handleDeleteCreation = (idToDelete: string) => {
    setHistory(prev => prev.filter(c => c.id !== idToDelete));
    // If the active creation is the one being deleted, close the preview.
    if (activeCreation?.id === idToDelete) {
        handleReset();
    }
  };

  const handleRenameCreation = (newName: string) => {
    if (!activeCreation) return;
    
    const newHistory = history.map(c => 
      c.id === activeCreation.id ? { ...c, name: newName } : c
    );
    setHistory(newHistory);
    setActiveCreation(prev => (prev ? { ...prev, name: newName } : null));
  };

  const handleImportClick = () => {
    importInputRef.current?.click();
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const json = event.target?.result as string;
            const parsed = JSON.parse(json);
            
            // Basic validation
            if (parsed.html && parsed.name) {
                const importedCreation: Creation = {
                    ...parsed,
                    timestamp: new Date(parsed.timestamp || Date.now()),
                    id: parsed.id || crypto.randomUUID()
                };
                
                // Add to history if not already there
                setHistory(prev => {
                    const exists = prev.some(c => c.id === importedCreation.id);
                    return exists ? prev : [importedCreation, ...prev];
                });

                // Set as active immediately
                setActiveCreation(importedCreation);
            } else {
                alert("Invalid creation file format.");
            }
        } catch (err) {
            console.error("Import error", err);
            alert("Failed to import creation.");
        }
        // Reset input
        if (importInputRef.current) importInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const isFocused = !!activeCreation || isGenerating;

  return (
    <div className="h-[100dvh] bg-dot-grid text-zinc-900 dark:text-zinc-50 selection:bg-blue-500/30 overflow-y-auto overflow-x-hidden relative flex flex-col transition-colors duration-300">
      
      {/* Theme Toggle - Top Right */}
      <div className={`fixed top-4 right-[24px] z-50 transition-opacity duration-300 ${isFocused ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
        <button
          onClick={toggleTheme}
          className="p-2 rounded-full bg-white/10 backdrop-blur border border-zinc-200 dark:border-zinc-800 shadow-sm hover:bg-white/20 transition-all"
          aria-label="Toggle Theme"
        >
          {theme === 'dark' ? (
            <SunIcon className="w-5 h-5 text-zinc-200" />
          ) : (
            <MoonIcon className="w-5 h-5 text-zinc-700" />
          )}
        </button>
      </div>

      {/* Centered Content Container */}
      <div 
        className={`
          min-h-full flex flex-col w-full max-w-7xl mx-auto px-4 sm:px-6 relative z-10 
          transition-all duration-700 cubic-bezier(0.4, 0, 0.2, 1)
          ${isFocused 
            ? 'opacity-0 scale-95 blur-sm pointer-events-none h-[100dvh] overflow-hidden' 
            : 'opacity-100 scale-100 blur-0'
          }
        `}
      >
        {/* Main Vertical Centering Wrapper */}
        <div className="flex-1 flex flex-col justify-center items-center w-full py-12 md:py-20">
          
          {/* 1. Hero Section */}
          <div className="w-full mb-8 md:mb-16">
              <Hero />
          </div>

          {/* 2. Input Section */}
          <div className="w-full flex justify-center mb-8">
              <InputArea onGenerate={handleGenerate} isGenerating={isGenerating} disabled={isFocused} />
          </div>

        </div>
        
        {/* 3. History Section & Footer - Stays at bottom */}
        <div className="flex-shrink-0 pb-6 w-full mt-auto flex flex-col items-center gap-6">
            <div className="w-full px-2 md:px-0">
                <CreationHistory history={history} onSelect={handleSelectCreation} onDelete={handleDeleteCreation} />
            </div>

        </div>
      </div>

      {/* Live Preview - Always mounted for smooth transition */}
      <LivePreview
        creation={activeCreation}
        isLoading={isGenerating}
        isFocused={isFocused}
        onReset={handleReset}
        onRefine={handleRefine}
        onRename={handleRenameCreation}
      />

      {/* Subtle Import Button (Bottom Right) */}
      <div className="fixed bottom-4 right-4 z-50">
        <button 
            onClick={handleImportClick}
            className="flex items-center space-x-2 p-2 text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors opacity-60 hover:opacity-100"
            title="Import Artifact"
        >
            <span className="text-xs font-medium uppercase tracking-wider hidden sm:inline">Upload previous artifact</span>
            <ArrowUpTrayIcon className="w-5 h-5" />
        </button>
        <input 
            type="file" 
            ref={importInputRef} 
            onChange={handleImportFile} 
            accept=".json" 
            className="hidden" 
        />
      </div>
    </div>
  );
};

export default App;