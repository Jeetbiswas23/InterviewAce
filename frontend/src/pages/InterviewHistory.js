import { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import axios from 'axios';
import { API, AuthContext } from '../App';
import { toast } from 'sonner';
import { ArrowLeft, Calendar, Target, Award, TrendingUp } from 'lucide-react';
import { format } from 'date-fns';

export default function InterviewHistory() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    try {
      const response = await axios.get(`${API}/interview-sessions`);
      setSessions(response.data);
    } catch (error) {
      toast.error('Failed to fetch session history');
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green-600 bg-green-50';
    if (score >= 60) return 'text-blue-600 bg-blue-50';
    if (score >= 40) return 'text-orange-600 bg-orange-50';
    return 'text-red-600 bg-red-50';
  };

  const averageScore = sessions.length > 0
    ? (sessions.reduce((sum, s) => sum + s.score, 0) / sessions.length).toFixed(1)
    : 0;

  const totalQuestions = sessions.reduce((sum, s) => sum + s.total_questions, 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-blue-50 to-indigo-100 p-4" data-testid="history-page">
      <div className="container mx-auto max-w-6xl py-8">
        <div className="mb-6">
          <Button variant="ghost" onClick={() => navigate('/dashboard')} className="gap-2" data-testid="back-btn">
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Button>
        </div>

        <div className="space-y-6">
          {/* Stats Overview */}
          <div className="grid md:grid-cols-3 gap-6">
            <Card className="border-0 shadow-xl" data-testid="total-sessions-card">
              <CardContent className="py-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl">
                    <Target className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <p className="text-3xl font-bold text-gray-900" data-testid="total-sessions">{sessions.length}</p>
                    <p className="text-sm text-gray-600">Total Sessions</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl" data-testid="total-questions-card">
              <CardContent className="py-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl">
                    <Award className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <p className="text-3xl font-bold text-gray-900" data-testid="total-questions">{totalQuestions}</p>
                    <p className="text-sm text-gray-600">Questions Practiced</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-xl" data-testid="average-score-card">
              <CardContent className="py-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-xl">
                    <TrendingUp className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <p className="text-3xl font-bold text-gray-900" data-testid="average-score">{averageScore}%</p>
                    <p className="text-sm text-gray-600">Average Score</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Session History */}
          <Card className="border-0 shadow-xl" data-testid="sessions-list">
            <CardHeader>
              <CardTitle className="text-2xl">Practice History</CardTitle>
              <CardDescription>View all your past practice sessions and performance</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-center py-8 text-gray-500">Loading history...</p>
              ) : sessions.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <Calendar className="h-16 w-16 text-gray-300 mx-auto" />
                  <p className="text-gray-500 text-lg">No practice sessions yet. Start practicing to see your history!</p>
                  <Button onClick={() => navigate('/practice')} className="mt-4 bg-gradient-to-r from-blue-600 to-indigo-600" data-testid="start-practicing-btn">
                    Start Practicing
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {sessions.map((session, idx) => (
                    <Card key={session.id} className="border hover:shadow-md" data-testid={`session-${idx}`}>
                      <CardContent className="py-4">
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-3">
                              <Calendar className="h-5 w-5 text-gray-400" />
                              <span className="text-sm text-gray-600" data-testid={`session-date-${idx}`}>
                                {format(new Date(session.created_at), 'PPP p')}
                              </span>
                            </div>
                            <div className="flex items-center gap-6">
                              <div>
                                <p className="text-sm text-gray-600">Questions</p>
                                <p className="text-lg font-semibold" data-testid={`session-questions-${idx}`}>{session.total_questions}</p>
                              </div>
                              <div>
                                <p className="text-sm text-gray-600">Correct</p>
                                <p className="text-lg font-semibold text-green-600" data-testid={`session-correct-${idx}`}>
                                  {session.questions_practiced.filter(q => q.is_correct).length}
                                </p>
                              </div>
                            </div>
                          </div>
                          <div className={`px-6 py-3 rounded-xl ${getScoreColor(session.score)}`}>
                            <p className="text-sm font-medium">Score</p>
                            <p className="text-3xl font-bold" data-testid={`session-score-${idx}`}>{session.score.toFixed(1)}%</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}