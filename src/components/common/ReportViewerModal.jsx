import React, { useState, useEffect } from 'react';
import { marked } from 'marked';

// Configure marked for better rendering
marked.setOptions({
    breaks: true,
    gfm: true,
});

/**
 * Full-screen modal for viewing yield reports in detail
 * Uses marked for markdown rendering (already available in the project)
 */
const ReportViewerModal = ({
    isOpen,
    onClose,
    reportContent,
    farmName,
    predictedYield,
    reportDate,
    onDownload,
    onNewForecast
}) => {
    const [isFullscreen, setIsFullscreen] = useState(false);

    // Close on escape key
    useEffect(() => {
        const handleEscape = (e) => {
            if (e.key === 'Escape') onClose();
        };
        if (isOpen) {
            document.addEventListener('keydown', handleEscape);
            document.body.style.overflow = 'hidden';
        }
        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.body.style.overflow = 'auto';
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const formattedDate = reportDate
        ? new Date(reportDate).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        })
        : 'Recently generated';

    // Parse markdown to HTML
    const parseMarkdown = (markdown) => {
        if (!markdown) return '';
        if (markdown.includes('<table') || markdown.includes('<h1') || markdown.includes('<div')) {
            return markdown;
        }
        try {
            return marked.parse(markdown);
        } catch (e) {
            console.error('Markdown parse error:', e);
            return markdown;
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={(e) => e.target === e.currentTarget && onClose()}
        >
            <div
                className={`
                    bg-white dark:bg-slate-900 rounded-2xl shadow-2xl 
                    flex flex-col overflow-hidden transition-all duration-300
                    ${isFullscreen
                        ? 'w-full h-full max-w-full max-h-full rounded-none'
                        : 'w-full max-w-5xl max-h-[90vh]'
                    }
                `}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-slate-700 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-500/10 dark:to-teal-500/10">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-500/20 rounded-xl flex items-center justify-center">
                            <i className="fas fa-chart-line text-2xl text-emerald-600 dark:text-emerald-400"></i>
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                                Yield Forecast Report
                            </h2>
                            <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-2">
                                <i className="fas fa-map-marker-alt"></i>
                                {farmName || 'Farm Report'}
                                <span className="mx-1">•</span>
                                <i className="fas fa-calendar-alt"></i>
                                {formattedDate}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {/* Predicted Yield Badge */}
                        {predictedYield && (
                            <div className="hidden sm:flex items-center gap-2 px-4 py-2 bg-emerald-100 dark:bg-emerald-500/20 rounded-xl">
                                <i className="fas fa-seedling text-emerald-600 dark:text-emerald-400"></i>
                                <div className="text-right">
                                    <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                                        {predictedYield}
                                    </p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">kg/ha yield</p>
                                </div>
                            </div>
                        )}

                        {/* Fullscreen Toggle */}
                        <button
                            onClick={() => setIsFullscreen(!isFullscreen)}
                            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-500 dark:text-gray-400 transition-colors"
                            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                        >
                            <i className={`fas ${isFullscreen ? 'fa-compress' : 'fa-expand'} text-lg`}></i>
                        </button>

                        {/* Close Button */}
                        <button
                            onClick={onClose}
                            className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 text-gray-500 hover:text-red-500 transition-colors"
                            title="Close"
                        >
                            <i className="fas fa-times text-lg"></i>
                        </button>
                    </div>
                </div>

                {/* Report Content */}
                <div className="flex-1 overflow-y-auto p-6 bg-white dark:bg-slate-900">
                    <div
                        className="prose prose-lg dark:prose-invert max-w-none
                            prose-headings:text-gray-900 dark:prose-headings:text-white
                            prose-h1:text-2xl prose-h1:font-bold prose-h1:border-b prose-h1:border-gray-200 dark:prose-h1:border-slate-700 prose-h1:pb-2
                            prose-h2:text-xl prose-h2:font-semibold prose-h2:text-emerald-600 dark:prose-h2:text-emerald-400
                            prose-h3:text-lg prose-h3:font-medium
                            prose-p:text-gray-700 dark:prose-p:text-gray-300
                            prose-strong:text-gray-900 dark:prose-strong:text-white
                            prose-ul:text-gray-700 dark:prose-ul:text-gray-300
                            prose-li:marker:text-emerald-500
                            prose-table:border-collapse prose-table:w-full
                            prose-th:bg-gray-100 dark:prose-th:bg-slate-800 prose-th:p-2 prose-th:text-left prose-th:border prose-th:border-gray-300 dark:prose-th:border-slate-600
                            prose-td:p-2 prose-td:border prose-td:border-gray-300 dark:prose-td:border-slate-600
                            prose-code:bg-gray-100 dark:prose-code:bg-slate-800 prose-code:px-1 prose-code:rounded
                        "
                        dangerouslySetInnerHTML={{ __html: parseMarkdown(reportContent || 'No report content available.') }}
                    />
                </div>

                {/* Footer Actions */}
                <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/50">
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                        <i className="fas fa-info-circle mr-1"></i>
                        Press ESC to close
                    </div>

                    <div className="flex items-center gap-3">
                        {onDownload && (
                            <button
                                onClick={onDownload}
                                className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg flex items-center gap-2 transition-colors"
                            >
                                <i className="fas fa-download"></i>
                                Download
                            </button>
                        )}
                        {onNewForecast && (
                            <button
                                onClick={onNewForecast}
                                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg flex items-center gap-2 transition-colors"
                            >
                                <i className="fas fa-sync-alt"></i>
                                New Forecast
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ReportViewerModal;
