import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import axios from 'axios';
import { API, AuthContext } from '../App';
import { useContext } from 'react';
import { toast } from 'sonner';
import { Brain, Mic, History, Sparkles, CheckCircle, Zap } from 'lucide-react';

export default function LandingPage() {
  const { login } = useContext(AuthContext);
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [loading, setLoading] = useState(false);
  
  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [registerData, setRegisterData] = useState({ email: '', password: '', name: '' });

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await axios.post(`${API}/auth/login`, loginData);
      login(response.data.access_token, response.data.user);
      toast.success('Welcome back!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await axios.post(`${API}/auth/register`, registerData);
      login(response.data.access_token, response.data.user);
      toast.success('Account created successfully!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  if (showAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-sky-50 via-blue-50 to-indigo-100 p-4">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-100/40 via-transparent to-transparent"></div>
        <Card className="w-full max-w-md relative z-10 shadow-2xl border-0 backdrop-blur-sm bg-white/80" data-testid="auth-card">
          <CardHeader className="space-y-3 pb-6">
            <div className="flex items-center justify-center mb-2">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl shadow-lg">
                <Brain className="h-8 w-8 text-white" />
              </div>
            </div>
            <CardTitle className="text-3xl font-bold text-center bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              InterviewAce
            </CardTitle>
            <CardDescription className="text-center text-base">
              Your AI-powered interview preparation platform
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={authMode} onValueChange={setAuthMode} className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="login" data-testid="login-tab">Login</TabsTrigger>
                <TabsTrigger value="register" data-testid="register-tab">Sign Up</TabsTrigger>
              </TabsList>
              
              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-4" data-testid="login-form">
                  <div className="space-y-2">
                    <Input
                      type="email"
                      placeholder="Email"
                      value={loginData.email}
                      onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                      required
                      className="h-11"
                      data-testid="login-email-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Input
                      type="password"
                      placeholder="Password"
                      value={loginData.password}
                      onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                      required
                      className="h-11"
                      data-testid="login-password-input"
                    />
                  </div>
                  <Button 
                    type="submit" 
                    className="w-full h-11 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold shadow-md"
                    disabled={loading}
                    data-testid="login-submit-btn"
                  >
                    {loading ? 'Logging in...' : 'Login'}
                  </Button>
                </form>
              </TabsContent>
              
              <TabsContent value="register">
                <form onSubmit={handleRegister} className="space-y-4" data-testid="register-form">
                  <div className="space-y-2">
                    <Input
                      type="text"
                      placeholder="Full Name"
                      value={registerData.name}
                      onChange={(e) => setRegisterData({ ...registerData, name: e.target.value })}
                      required
                      className="h-11"
                      data-testid="register-name-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Input
                      type="email"
                      placeholder="Email"
                      value={registerData.email}
                      onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                      required
                      className="h-11"
                      data-testid="register-email-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Input
                      type="password"
                      placeholder="Password"
                      value={registerData.password}
                      onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                      required
                      className="h-11"
                      data-testid="register-password-input"
                    />
                  </div>
                  <Button 
                    type="submit" 
                    className="w-full h-11 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold shadow-md"
                    disabled={loading}
                    data-testid="register-submit-btn"
                  >
                    {loading ? 'Creating account...' : 'Create Account'}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
            
            <Button 
              variant="ghost" 
              className="w-full mt-4" 
              onClick={() => setShowAuth(false)}
              data-testid="back-to-home-btn"
            >
              Back to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-blue-50 to-indigo-100">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-100/60 via-transparent to-transparent"></div>
        
        <div className="container mx-auto px-4 py-20 relative z-10">
          <div className="max-w-4xl mx-auto text-center space-y-8 fade-in">
            <div className="inline-flex items-center gap-2 bg-white/60 backdrop-blur-sm px-6 py-2 rounded-full border border-blue-200 shadow-sm mb-4">
              <Sparkles className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium text-blue-700">AI-Powered Interview Prep</span>
            </div>
            
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight">
              Ace Your Next Interview with
              <span className="block mt-2 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
                AI-Powered Practice
              </span>
            </h1>
            
            <p className="text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
              Master your interview skills with voice-based practice sessions, instant AI feedback, and comprehensive answer tracking
            </p>
            
            <div className="flex flex-wrap gap-4 justify-center pt-4">
              <Button 
                size="lg" 
                className="h-14 px-8 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold text-lg shadow-lg hover:shadow-xl"
                onClick={() => setShowAuth(true)}
                data-testid="get-started-btn"
              >
                Get Started Free
              </Button>
              <Button 
                size="lg" 
                variant="outline" 
                className="h-14 px-8 border-2 border-blue-600 text-blue-600 hover:bg-blue-50 font-semibold text-lg"
                onClick={() => setShowAuth(true)}
                data-testid="learn-more-btn"
              >
                Learn More
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="container mx-auto px-4 py-20">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16 slide-up">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Everything You Need to Succeed
            </h2>
            <p className="text-lg text-gray-600">
              Powerful features designed to help you excel in your interviews
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="border-0 shadow-xl hover:shadow-2xl bg-white/80 backdrop-blur-sm" data-testid="feature-questions">
              <CardHeader>
                <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl w-fit mb-4">
                  <CheckCircle className="h-6 w-6 text-white" />
                </div>
                <CardTitle className="text-xl">Question Bank</CardTitle>
                <CardDescription className="text-base">
                  Create and organize your interview questions with model answers for easy reference
                </CardDescription>
              </CardHeader>
            </Card>
            
            <Card className="border-0 shadow-xl hover:shadow-2xl bg-white/80 backdrop-blur-sm" data-testid="feature-voice">
              <CardHeader>
                <div className="p-3 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl w-fit mb-4">
                  <Mic className="h-6 w-6 text-white" />
                </div>
                <CardTitle className="text-xl">Voice Practice</CardTitle>
                <CardDescription className="text-base">
                  Practice answering questions using your voice with real-time speech-to-text conversion
                </CardDescription>
              </CardHeader>
            </Card>
            
            <Card className="border-0 shadow-xl hover:shadow-2xl bg-white/80 backdrop-blur-sm" data-testid="feature-ai">
              <CardHeader>
                <div className="p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl w-fit mb-4">
                  <Zap className="h-6 w-6 text-white" />
                </div>
                <CardTitle className="text-xl">AI Evaluation</CardTitle>
                <CardDescription className="text-base">
                  Get instant feedback from AI on your answers with detailed scoring and improvement tips
                </CardDescription>
              </CardHeader>
            </Card>
            
            <Card className="border-0 shadow-xl hover:shadow-2xl bg-white/80 backdrop-blur-sm" data-testid="feature-history">
              <CardHeader>
                <div className="p-3 bg-gradient-to-br from-pink-500 to-pink-600 rounded-xl w-fit mb-4">
                  <History className="h-6 w-6 text-white" />
                </div>
                <CardTitle className="text-xl">Practice History</CardTitle>
                <CardDescription className="text-base">
                  Track your progress with detailed history of all practice sessions and scores
                </CardDescription>
              </CardHeader>
            </Card>
            
            <Card className="border-0 shadow-xl hover:shadow-2xl bg-white/80 backdrop-blur-sm" data-testid="feature-storage">
              <CardHeader>
                <div className="p-3 bg-gradient-to-br from-teal-500 to-teal-600 rounded-xl w-fit mb-4">
                  <Brain className="h-6 w-6 text-white" />
                </div>
                <CardTitle className="text-xl">Local Storage</CardTitle>
                <CardDescription className="text-base">
                  All your data is safely stored and persists across sessions for seamless learning
                </CardDescription>
              </CardHeader>
            </Card>
            
            <Card className="border-0 shadow-xl hover:shadow-2xl bg-white/80 backdrop-blur-sm" data-testid="feature-analytics">
              <CardHeader>
                <div className="p-3 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl w-fit mb-4">
                  <Sparkles className="h-6 w-6 text-white" />
                </div>
                <CardTitle className="text-xl">Smart Analytics</CardTitle>
                <CardDescription className="text-base">
                  View detailed analytics and insights to understand your strengths and areas for improvement
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="container mx-auto px-4 py-20">
        <Card className="max-w-4xl mx-auto border-0 shadow-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white" data-testid="cta-section">
          <CardContent className="py-16 px-8 text-center space-y-6">
            <h2 className="text-3xl sm:text-4xl font-bold">
              Ready to Transform Your Interview Prep?
            </h2>
            <p className="text-lg text-blue-100 max-w-2xl mx-auto">
              Join thousands of candidates who have aced their interviews with our AI-powered platform
            </p>
            <Button 
              size="lg" 
              className="h-14 px-8 bg-white text-blue-600 hover:bg-gray-100 font-semibold text-lg shadow-lg"
              onClick={() => setShowAuth(true)}
              data-testid="cta-get-started-btn"
            >
              Start Practicing Now
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}