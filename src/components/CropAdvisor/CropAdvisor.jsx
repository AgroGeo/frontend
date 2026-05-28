import { useState, useRef, useEffect } from 'react';
import useTranslation from '@utils/translations';
import api from '@services/api';
import { useWeather } from '@contexts/WeatherContext';
import { useLocation } from '@contexts/LocationContext';
import { useUser } from '@contexts/UserContext';
import { useNotifications } from '@contexts/NotificationContext';

// Format AI response with markdown-style formatting
const formatAIResponse = (text) => {
  if (!text) return '';
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code class="px-1 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-xs">$1</code>')
    .replace(/• /g, '<br>• ')
    .replace(/\n\n/g, '<br><br>')
    .replace(/\n/g, '<br>');
};

const CropAdvisor = () => {
  const { t } = useTranslation();
  const { weatherData } = useWeather();
  const { location } = useLocation();
  const { getUserId } = useUser();
  const { triggerDiseasePestNotification } = useNotifications();
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const fileInputRef = useRef(null);
  const chatContainerRef = useRef(null);

  // Initialize chat session
  useEffect(() => {
    const initSession = async () => {
      try {
        const session = await api.createChatSession();
        setSessionId(session.id);
      } catch (error) {
        console.error('Error creating session:', error);
      }
    };
    initSession();
  }, []);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  // Example prompts with relevant agricultural images
  const examplePrompts = [
    {
      text: "What's wrong with this plant?",
      icon: 'fa-bug',
      color: 'from-red-500 to-pink-500',
      bgColor: 'from-red-50 to-pink-50 dark:from-red-900/20 dark:to-pink-900/20',
      description: 'Disease Detection',
      // Diseased plant leaf image
      image: 'https://images.unsplash.com/photo-1598512752271-33f913a5af13?w=200&h=150&fit=crop&crop=center'
    },
    {
      text: "How can I improve soil fertility?",
      icon: 'fa-mountain',
      color: 'from-amber-500 to-orange-500',
      bgColor: 'from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20',
      description: 'Soil Health',
      // Healthy soil with plants image
      image: 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=200&h=150&fit=crop&crop=center'
    },
    {
      text: "Best irrigation schedule for wheat?",
      icon: 'fa-tint',
      color: 'from-blue-500 to-cyan-500',
      bgColor: 'from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20',
      description: 'Irrigation Tips',
      // Wheat field with irrigation
      image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=200&h=150&fit=crop&crop=center'
    },
    {
      text: "Identify pests on my crop",
      icon: 'fa-spider',
      color: 'from-green-500 to-emerald-500',
      bgColor: 'from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20',
      description: 'Pest Control',
      // Close up of crop leaves (pest inspection context)
      image: 'https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?w=200&h=150&fit=crop&crop=center'
    }
  ];

  const handleImageSelect = (file) => {
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) handleImageSelect(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      handleImageSelect(file);
    }
  };

  const clearImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const clearAllMessages = () => {
    setMessages([]);
    clearImage();
  };

  const handleExampleClick = async (prompt) => {
    // Set the text input immediately
    setInputValue(prompt.text);

    // For example queries, just send as text without requiring image
    // This avoids CORS issues when fetching images from external URLs
    // User can still upload their own image if they want

    // Optional: Try to load image for preview, but don't block on failure
    if (prompt.image) {
      try {
        const response = await fetch(prompt.image, { mode: 'cors' });
        if (response.ok) {
          const blob = await response.blob();
          const file = new File([blob], 'example-image.jpg', { type: blob.type });
          handleImageSelect(file);
        }
      } catch (error) {
        // If image fails to load (CORS, network, etc), just continue without it
        // The user can still send the text query
        console.log('Example image could not be loaded, continuing with text only');
      }
    }
  };

  const handleSend = async () => {
    if (!inputValue.trim() && !selectedImage) return;

    // Create session if not available
    let currentSessionId = sessionId;
    if (!currentSessionId) {
      try {
        const session = await api.createChatSession();
        currentSessionId = session.id;
        setSessionId(session.id);
      } catch (err) {
        console.error('Failed to create session:', err);
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: 'Unable to connect to the server. Please check your internet connection and try again.'
        }]);
        return;
      }
    }

    // Store the message content BEFORE clearing
    const messageContent = inputValue.trim();
    const imageToSend = selectedImage;
    const imagePreviewToShow = imagePreview;

    const userMessage = {
      role: 'user',
      content: messageContent,
      image: imagePreviewToShow
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    setInputValue('');
    if (imageToSend) clearImage(); // Clear image input immediately after sending for better UX

    try {
      let response;

      if (imageToSend) {
        // Send image with text
        const formData = new FormData();
        formData.append('image', imageToSend);
        formData.append('prompt', messageContent || 'Analyze this crop image for health, diseases, and provide recommendations');
        formData.append('session_id', currentSessionId); // Include session ID for context
        formData.append('user_id', getUserId()); // Link to user

        response = await api.analyzeImageAndText(formData);
      } else {
        // Text only - Inject context
        const context = {
          user_id: getUserId()
        };
        if (location?.name) context.location = location.name;
        if (weatherData?.current) {
          context.weather = {
            temperature: weatherData.current.temperature,
            humidity: weatherData.current.humidity,
            description: weatherData.current.description
          };
        }

        response = await api.sendChatMessage(currentSessionId, messageContent, context);
      }

      const aiMessage = {
        role: 'assistant',
        content: response.analysis || response.response || response.ai_response || 'I analyzed your request. Please provide more details for a better response.'
      };

      setMessages(prev => [...prev, aiMessage]);

      // Check for disease/pest detection in image analysis response (only for image uploads)
      if (imageToSend && aiMessage.content) {
        const responseText = aiMessage.content.toLowerCase();

        // Common disease keywords
        const diseaseKeywords = ['disease', 'blight', 'rust', 'mildew', 'rot', 'wilt', 'leaf spot', 'fungal', 'bacterial', 'viral', 'infection', 'infected'];
        const pestKeywords = ['pest', 'aphid', 'mite', 'caterpillar', 'beetle', 'insect', 'worm', 'larvae', 'infestation', 'bug'];

        // Check for disease detection
        const foundDisease = diseaseKeywords.some(keyword => responseText.includes(keyword));
        const foundPest = pestKeywords.some(keyword => responseText.includes(keyword));

        // Extract issue name from response (simple heuristic)
        if (foundDisease) {
          // Try to find specific disease name
          const diseaseMatch = aiMessage.content.match(/(?:detected|identified|found|appears to be|signs of)\s*(?:a\s+)?([A-Za-z\s]+(?:disease|blight|rust|mildew|rot|wilt|spot))/i);
          const issueName = diseaseMatch ? diseaseMatch[1].trim() : 'Crop Disease';
          triggerDiseasePestNotification('disease', issueName);
        } else if (foundPest) {
          const pestMatch = aiMessage.content.match(/(?:detected|identified|found|appears to be|signs of)\s*(?:a\s+)?([A-Za-z\s]+(?:aphid|mite|caterpillar|beetle|insect|worm|infestation))/i);
          const issueName = pestMatch ? pestMatch[1].trim() : 'Pest Infestation';
          triggerDiseasePestNotification('pest', issueName);
        }
      }
    } catch (error) {
      console.error('Error:', error);

      // If session not found (404), create new session and retry once
      if (error.response?.status === 404 && currentSessionId) {
        console.log('Session not found, creating new session and retrying...');
        try {
          const newSession = await api.createChatSession();
          setSessionId(newSession.id);

          // Retry sending the message with new session
          const context = {
            user_id: getUserId()
          };
          if (location?.name) context.location = location.name;
          if (weatherData?.current) {
            context.weather = {
              temperature: weatherData.current.temperature,
              humidity: weatherData.current.humidity,
              description: weatherData.current.description
            };
          }

          const retryResponse = await api.sendChatMessage(newSession.id, messageContent, context);
          const aiMessage = {
            role: 'assistant',
            content: retryResponse.response || retryResponse.ai_response || 'Response received.'
          };
          setMessages(prev => [...prev, aiMessage]);
          return; // Success after retry
        } catch (retryError) {
          console.error('Retry also failed:', retryError);
        }
      }

      // Provide more helpful error messages based on error type
      let errorMessage = 'Sorry, I encountered an error. Please try again.';
      if (error.message?.includes('Network')) {
        errorMessage = 'Unable to connect to the server. Please check your internet connection.';
      } else if (error.response?.status === 500) {
        errorMessage = 'The server encountered an issue. Please try again in a moment.';
      } else if (error.response?.status === 404) {
        errorMessage = 'Session expired. Please try again - a new session has been created.';
      }

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: errorMessage
      }]);
      // Don't clear image on error so user can retry
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-8rem)] flex flex-col animate-fade-in">
      {/* Header */}
      <div className="glass rounded-xl p-4 md:p-5 card-bg mb-3 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-11 h-11 md:w-12 md:h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center shadow-lg">
              <i className="fas fa-robot text-white text-lg md:text-xl"></i>
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
                Crop Advisor AI
              </h1>
              <p className="text-sm md:text-base text-gray-600 dark:text-gray-400">{t('cropAdvisorDesc')}</p>
            </div>
          </div>
          {messages.length > 0 && (
            <button
              onClick={clearAllMessages}
              className="px-4 py-2 text-sm bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-200 dark:hover:bg-red-900/50 transition-all flex items-center gap-2"
            >
              <i className="fas fa-trash text-sm"></i>
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Chat Container */}
      <div
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto glass rounded-xl p-4 card-bg space-y-4 mb-4"
      >
        {messages.length === 0 ? (
          // Welcome screen with example prompts
          <div className="flex flex-col items-center justify-center h-full text-center p-4">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-xl mb-4">
              <i className="fas fa-leaf text-white text-3xl"></i>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-gray-200 mb-3">
              How can I help you today?
            </h2>
            <p className="text-base md:text-lg text-gray-600 dark:text-gray-400 mb-8 max-w-md">
              Upload crop images for analysis, ask about pests, diseases, soil health, or get farming recommendations.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-2xl">
              {examplePrompts.map((prompt, index) => (
                <button
                  key={index}
                  onClick={() => handleExampleClick(prompt)}
                  className={`bg-gradient-to-br ${prompt.bgColor} border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden text-left hover:shadow-lg transition-all transform hover:scale-105 group`}
                >
                  {/* Image */}
                  <div className="relative h-24 overflow-hidden">
                    <img
                      src={prompt.image}
                      alt={prompt.description}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                    <div
                      className={`absolute inset-0 bg-gradient-to-br ${prompt.color} flex items-center justify-center`}
                      style={{ display: 'none' }}
                    >
                      <i className={`fas ${prompt.icon} text-white text-3xl`}></i>
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
                    <div className={`absolute top-2 left-2 w-8 h-8 bg-gradient-to-br ${prompt.color} rounded-lg flex items-center justify-center shadow-md`}>
                      <i className={`fas ${prompt.icon} text-white text-sm`}></i>
                    </div>
                  </div>
                  {/* Text */}
                  <div className="p-4">
                    <p className="text-base font-semibold text-gray-600 dark:text-gray-400">{prompt.description}</p>
                    <p className="text-lg font-bold text-gray-800 dark:text-gray-200 mt-2">{prompt.text}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          // Chat messages
          messages.map((msg, index) => (
            <div
              key={index}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in-up`}
            >
              <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${msg.role === 'user'
                ? 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white'
                : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-gray-700'
                }`}>
                {msg.image && (
                  <img src={msg.image} alt="Uploaded" className="w-32 h-32 object-cover rounded-lg mb-2 border-2 border-white/20" />
                )}
                {msg.role === 'assistant' ? (
                  <div
                    className="text-base leading-relaxed prose prose-base dark:prose-invert max-w-none"
                    dangerouslySetInnerHTML={{ __html: formatAIResponse(msg.content) }}
                  />
                ) : (
                  <p className="text-base leading-relaxed font-medium">{msg.content}</p>
                )}
              </div>
            </div>
          ))
        )}

        {/* Loading indicator */}
        {isLoading && (
          <div className="flex justify-start animate-fade-in">
            <div className="bg-white dark:bg-gray-800 rounded-2xl px-4 py-3 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Image Preview - Thumbnail like Gemini/ChatGPT */}
      {imagePreview && (
        <div className="flex-shrink-0 mb-2 px-2">
          <div className="relative inline-block group">
            <img src={imagePreview} alt="Preview" className="h-24 w-24 object-cover rounded-xl border-2 border-blue-500 shadow-md" />
            <button
              onClick={clearImage}
              className="absolute -top-2 -right-2 w-7 h-7 bg-red-500 text-white rounded-full text-sm flex items-center justify-center hover:bg-red-600 shadow-lg"
            >
              <i className="fas fa-times text-white"></i>
            </button>
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 rounded-xl transition-all"></div>
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="flex-shrink-0 glass rounded-xl p-3 card-bg border-2 border-purple-200 dark:border-purple-800">
        <div className="flex items-end gap-2">
          {/* Image Upload Button */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-3 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-xl transition-all"
            title="Upload image"
          >
            <i className="fas fa-image text-gray-600 dark:text-gray-400"></i>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Text Input */}
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={t('askQuestion')}
            rows="1"
            className="flex-1 px-4 py-3 text-base rounded-xl border-0 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-purple-500 resize-none"
            style={{ minHeight: '48px', maxHeight: '120px' }}
            disabled={isLoading}
          />

          {/* Send Button */}
          <button
            onClick={handleSend}
            disabled={isLoading || (!inputValue.trim() && !selectedImage)}
            className="p-3 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white rounded-xl transition-all shadow-lg hover:shadow-xl"
          >
            <i className={`fas ${isLoading ? 'fa-spinner fa-spin' : 'fa-paper-plane'}`}></i>
          </button>
        </div>
        <p className="text-base text-gray-500 dark:text-gray-400 mt-2 text-center">
          Upload images or ask about crops, diseases, pests, and farming
        </p>
      </div>

      {/* Drop overlay */}
      <div
        onDragOver={(e) => { e.preventDefault(); }}
        onDrop={handleDrop}
        className="fixed inset-0 pointer-events-none"
      />
    </div>
  );
};

export default CropAdvisor;
