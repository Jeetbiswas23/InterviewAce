import { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import axios from 'axios';
import { API, AuthContext } from '../App';
import { toast } from 'sonner';
import { ArrowLeft, Mic, MicOff, Volume2, CheckCircle, XCircle, ArrowRight } from 'lucide-react';

export default function PracticeMode() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [evaluation, setEvaluation] = useState(null);
  const [sessionResults, setSessionResults] = useState([]);
  const [isComplete, setIsComplete] = useState(false);
  const [loading, setLoading] = useState(true);
  const [recognitionSupported, setRecognitionSupported] = useState(false);
  
  const [recognition, setRecognition] = useState(null);

  useEffect(() => {
    fetchQuestions();
    
    // Check for speech recognition support
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognitionInstance = new SpeechRecognition();
      recognitionInstance.continuous = true;
      recognitionInstance.interimResults = true;
      recognitionInstance.lang = 'en-US';
      
      recognitionInstance.onresult = (event) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setUserAnswer(transcript);
      };
      
      recognitionInstance.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        toast.error('Speech recognition error: ' + event.error);
        setIsRecording(false);
      };
      
      recognitionInstance.onend = () => {
        setIsRecording(false);
      };
      
      setRecognition(recognitionInstance);
      setRecognitionSupported(true);
    } else {
      toast.error('Speech recognition not supported in this browser');
    }
  }, []);

  const fetchQuestions = async () => {
    try {
      const response = await axios.get(`${API}/questions`);
      if (response.data.length === 0) {
        toast.error('No questions available. Please add some questions first.');
        navigate('/dashboard');
        return;
      }
      setQuestions(response.data);
    } catch (error) {
      toast.error('Failed to fetch questions');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const toggleRecording = () => {
    if (!recognitionSupported) {
      toast.error('Speech recognition not supported');
      return;
    }
    
    if (isRecording) {
      recognition.stop();
      setIsRecording(false);
    } else {
      setUserAnswer('');
      recognition.start();
      setIsRecording(true);
      toast.success('Listening... Speak now');
    }
  };

  const speakText = (text) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!userAnswer.trim()) {
      toast.error('Please provide an answer');
      return;
    }
    
    if (isRecording) {
      recognition.stop();
      setIsRecording(false);
    }
    
    setLoading(true);
    try {
      const response = await axios.post(`${API}/evaluate-answer`, {
        question: questions[currentIndex].question,
        expected_answer: questions[currentIndex].answer,
        user_answer: userAnswer
      });
      
      setEvaluation(response.data);
      
      // Store result
      const result = {
        question: questions[currentIndex].question,
        user_answer: userAnswer,
        expected_answer: questions[currentIndex].answer,
        score: response.data.score,
        feedback: response.data.feedback,
        is_correct: response.data.is_correct
      };
      
      setSessionResults([...sessionResults, result]);
      
      toast.success(`Score: ${response.data.score}/100`);
    } catch (error) {
      toast.error('Failed to evaluate answer');
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setUserAnswer('');
      setEvaluation(null);
    } else {
      finishSession();
    }
  };

  const finishSession = async () => {
    const totalScore = sessionResults.reduce((sum, r) => sum + r.score, 0);
    const averageScore = totalScore / sessionResults.length;
    
    try {
      await axios.post(`${API}/interview-sessions`, {
        questions_practiced: sessionResults,
        total_questions: questions.length,
        score: averageScore
      });
      
      setIsComplete(true);
      toast.success('Practice session completed!');
    } catch (error) {
      toast.error('Failed to save session');
    }
  };

  if (loading && questions.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-sky-50 via-blue-50 to-indigo-100">
        <p className="text-xl">Loading questions...</p>
      </div>
    );
  }

  if (isComplete) {
    const totalScore = sessionResults.reduce((sum, r) => sum + r.score, 0);
    const averageScore = (totalScore / sessionResults.length).toFixed(1);
    
    return (
      <div className="min-h-screen bg-gradient-to-br from-sky-50 via-blue-50 to-indigo-100 p-4" data-testid="practice-complete">
        <div className="container mx-auto max-w-4xl py-8">
          <Card className="border-0 shadow-2xl">
            <CardHeader className="text-center space-y-4 pb-8">
              <div className="flex justify-center">
                <div className="p-4 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full">
                  <CheckCircle className="h-16 w-16 text-white" />
                </div>
              </div>
              <CardTitle className="text-4xl font-bold">Session Complete!</CardTitle>
              <CardDescription className="text-lg">Great job on completing your practice session</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="text-center space-y-2">
                <p className="text-6xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  {averageScore}%
                </p>
                <p className="text-gray-600">Average Score</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4 py-4">
                <div className="text-center p-4 bg-blue-50 rounded-xl">
                  <p className="text-3xl font-bold text-blue-600">{sessionResults.length}</p>
                  <p className="text-sm text-gray-600">Questions Practiced</p>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-xl">
                  <p className="text-3xl font-bold text-green-600">{sessionResults.filter(r => r.is_correct).length}</p>
                  <p className="text-sm text-gray-600">Correct Answers</p>
                </div>
              </div>
              
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">Session Summary</h3>
                {sessionResults.map((result, idx) => (
                  <Card key={idx} className="border" data-testid={`result-${idx}`}>
                    <CardContent className="py-4">
                      <div className="flex items-start gap-3">
                        <div className={`p-2 rounded-lg ${result.is_correct ? 'bg-green-100' : 'bg-orange-100'}`}>
                          {result.is_correct ? (
                            <CheckCircle className="h-5 w-5 text-green-600" />
                          ) : (
                            <XCircle className="h-5 w-5 text-orange-600" />
                          )}
                        </div>
                        <div className="flex-1 space-y-2">
                          <p className="font-semibold">{result.question}</p>
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-600">Score:</span>
                            <span className="font-semibold text-blue-600">{result.score}/100</span>
                          </div>
                          <p className="text-sm text-gray-600">{result.feedback}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              
              <div className="flex gap-3 pt-4">
                <Button onClick={() => navigate('/dashboard')} className="flex-1" variant="outline" data-testid="back-to-dashboard-btn">
                  Back to Dashboard
                </Button>
                <Button onClick={() => navigate('/history')} className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600" data-testid="view-history-btn">
                  View History
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const progress = ((currentIndex + 1) / questions.length) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-blue-50 to-indigo-100 p-4" data-testid="practice-mode">
      <div className="container mx-auto max-w-4xl py-8">
        <div className="mb-6">
          <Button variant="ghost" onClick={() => navigate('/dashboard')} className="gap-2" data-testid="back-btn">
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Button>
        </div>
        
        <Card className="border-0 shadow-2xl">
          <CardHeader>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <CardTitle className="text-2xl">Practice Session</CardTitle>
                <span className="text-sm font-medium text-gray-600" data-testid="question-counter">
                  Question {currentIndex + 1} of {questions.length}
                </span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Question */}
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <h3 className="text-xl font-semibold text-gray-900 mb-3" data-testid="current-question">
                    {currentQuestion?.question}
                  </h3>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => speakText(currentQuestion?.question)}
                  className="gap-2"
                  data-testid="speak-question-btn"
                >
                  <Volume2 className="h-4 w-4" />
                  Listen
                </Button>
              </div>
            </div>
            
            {/* Voice Recording */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Your Answer</label>
                <Button
                  variant={isRecording ? 'destructive' : 'default'}
                  onClick={toggleRecording}
                  className={`gap-2 ${isRecording ? 'recording-pulse' : ''}`}
                  disabled={!recognitionSupported}
                  data-testid="record-btn"
                >
                  {isRecording ? (
                    <>
                      <MicOff className="h-4 w-4" />
                      Stop Recording
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4" />
                      Start Recording
                    </>
                  )}
                </Button>
              </div>
              
              <div className="min-h-[150px] p-4 border-2 border-dashed rounded-lg bg-white" data-testid="answer-display">
                {isRecording && (
                  <div className="text-center text-red-500 font-medium mb-2">
                    🔴 Recording...
                  </div>
                )}
                <p className="text-gray-700 whitespace-pre-wrap">
                  {userAnswer || 'Click "Start Recording" and speak your answer...'}
                </p>
              </div>
            </div>
            
            {/* Evaluation Result */}
            {evaluation && (
              <Card className={`border-2 ${evaluation.is_correct ? 'border-green-500 bg-green-50' : 'border-orange-500 bg-orange-50'}`} data-testid="evaluation-result">
                <CardContent className="py-4 space-y-3">
                  <div className="flex items-center gap-3">
                    {evaluation.is_correct ? (
                      <CheckCircle className="h-6 w-6 text-green-600" />
                    ) : (
                      <XCircle className="h-6 w-6 text-orange-600" />
                    )}
                    <div>
                      <p className="font-semibold text-lg" data-testid="score-display">
                        Score: {evaluation.score}/100
                      </p>
                      <p className="text-sm text-gray-600">
                        {evaluation.is_correct ? 'Great answer!' : 'Good effort! Keep practicing.'}
                      </p>
                    </div>
                  </div>
                  <div className="pt-2">
                    <p className="text-sm font-medium text-gray-700 mb-1">AI Feedback:</p>
                    <p className="text-sm text-gray-600" data-testid="feedback-display">{evaluation.feedback}</p>
                  </div>
                  <div className="pt-2">
                    <p className="text-sm font-medium text-gray-700 mb-1">Expected Answer:</p>
                    <p className="text-sm text-gray-600">{currentQuestion.answer}</p>
                  </div>
                </CardContent>
              </Card>
            )}
            
            {/* Actions */}
            <div className="flex gap-3 pt-4">
              {!evaluation ? (
                <Button
                  onClick={handleSubmitAnswer}
                  disabled={!userAnswer.trim() || loading}
                  className="flex-1 h-12 bg-gradient-to-r from-blue-600 to-indigo-600 text-lg font-semibold"
                  data-testid="submit-answer-btn"
                >
                  {loading ? 'Evaluating...' : 'Submit Answer'}
                </Button>
              ) : (
                <Button
                  onClick={handleNext}
                  className="flex-1 h-12 bg-gradient-to-r from-blue-600 to-indigo-600 text-lg font-semibold gap-2"
                  data-testid="next-question-btn"
                >
                  {currentIndex < questions.length - 1 ? (
                    <>
                      Next Question
                      <ArrowRight className="h-5 w-5" />
                    </>
                  ) : (
                    'Finish Session'
                  )}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}