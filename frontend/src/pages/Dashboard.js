import { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import axios from 'axios';
import { API, AuthContext } from '../App';
import { toast } from 'sonner';
import { Plus, LogOut, Mic, History, Edit, Trash2, BookOpen } from 'lucide-react';

export default function Dashboard() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [formData, setFormData] = useState({ question: '', answer: '' });

  useEffect(() => {
    fetchQuestions();
  }, []);

  const fetchQuestions = async () => {
    try {
      const response = await axios.get(`${API}/questions`);
      setQuestions(response.data);
    } catch (error) {
      toast.error('Failed to fetch questions');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingQuestion) {
        await axios.put(`${API}/questions/${editingQuestion.id}`, formData);
        toast.success('Question updated successfully');
      } else {
        await axios.post(`${API}/questions`, formData);
        toast.success('Question added successfully');
      }
      setDialogOpen(false);
      setFormData({ question: '', answer: '' });
      setEditingQuestion(null);
      fetchQuestions();
    } catch (error) {
      toast.error('Failed to save question');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this question?')) return;
    try {
      await axios.delete(`${API}/questions/${id}`);
      toast.success('Question deleted');
      fetchQuestions();
    } catch (error) {
      toast.error('Failed to delete question');
    }
  };

  const handleEdit = (question) => {
    setEditingQuestion(question);
    setFormData({ question: question.question, answer: question.answer });
    setDialogOpen(true);
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setEditingQuestion(null);
    setFormData({ question: '', answer: '' });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-blue-50 to-indigo-100" data-testid="dashboard-page">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-40 shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl">
                <BookOpen className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">InterviewAce</h1>
                <p className="text-sm text-gray-600">Welcome, {user?.name}!</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button 
                variant="outline" 
                onClick={() => navigate('/history')}
                className="gap-2"
                data-testid="view-history-btn"
              >
                <History className="h-4 w-4" />
                History
              </Button>
              <Button 
                variant="outline" 
                onClick={logout}
                className="gap-2"
                data-testid="logout-btn"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Action Cards */}
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white cursor-pointer hover:shadow-2xl" onClick={() => navigate('/practice')} data-testid="practice-card">
              <CardContent className="py-12 text-center space-y-4">
                <div className="flex justify-center">
                  <div className="p-4 bg-white/20 backdrop-blur-sm rounded-2xl">
                    <Mic className="h-12 w-12" />
                  </div>
                </div>
                <h2 className="text-3xl font-bold">Practice Yourself</h2>
                <p className="text-blue-100 text-lg">Start a voice-based practice session with AI evaluation</p>
              </CardContent>
            </Card>

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Card className="border-0 shadow-xl bg-gradient-to-br from-purple-600 to-pink-600 text-white cursor-pointer hover:shadow-2xl" onClick={() => setDialogOpen(true)} data-testid="add-question-card">
                  <CardContent className="py-12 text-center space-y-4">
                    <div className="flex justify-center">
                      <div className="p-4 bg-white/20 backdrop-blur-sm rounded-2xl">
                        <Plus className="h-12 w-12" />
                      </div>
                    </div>
                    <h2 className="text-3xl font-bold">Add Question</h2>
                    <p className="text-purple-100 text-lg">Create new interview questions and answers</p>
                  </CardContent>
                </Card>
              </DialogTrigger>
              <DialogContent className="max-w-2xl" data-testid="question-dialog">
                <DialogHeader>
                  <DialogTitle className="text-2xl">{editingQuestion ? 'Edit Question' : 'Add New Question'}</DialogTitle>
                  <DialogDescription>Add interview questions and model answers to your collection</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Question</label>
                    <Textarea
                      placeholder="Enter your interview question..."
                      value={formData.question}
                      onChange={(e) => setFormData({ ...formData, question: e.target.value })}
                      required
                      rows={3}
                      className="resize-none"
                      data-testid="question-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Model Answer</label>
                    <Textarea
                      placeholder="Enter the ideal answer..."
                      value={formData.answer}
                      onChange={(e) => setFormData({ ...formData, answer: e.target.value })}
                      required
                      rows={6}
                      className="resize-none"
                      data-testid="answer-input"
                    />
                  </div>
                  <div className="flex gap-3 justify-end">
                    <Button type="button" variant="outline" onClick={handleDialogClose} data-testid="cancel-btn">
                      Cancel
                    </Button>
                    <Button type="submit" className="bg-gradient-to-r from-blue-600 to-indigo-600" data-testid="save-question-btn">
                      {editingQuestion ? 'Update' : 'Add'} Question
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {/* Questions List */}
          <Card className="border-0 shadow-xl" data-testid="questions-list">
            <CardHeader>
              <CardTitle className="text-2xl">Your Question Bank</CardTitle>
              <CardDescription>Manage your interview questions and practice answers</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-center py-8 text-gray-500">Loading questions...</p>
              ) : questions.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <BookOpen className="h-16 w-16 text-gray-300 mx-auto" />
                  <p className="text-gray-500 text-lg">No questions yet. Add your first question to get started!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {questions.map((q) => (
                    <Card key={q.id} className="border border-gray-200 hover:shadow-md" data-testid={`question-${q.id}`}>
                      <CardContent className="py-4">
                        <div className="flex justify-between items-start gap-4">
                          <div className="flex-1 space-y-2">
                            <h3 className="font-semibold text-lg text-gray-900">{q.question}</h3>
                            <p className="text-gray-600 text-sm leading-relaxed">{q.answer}</p>
                          </div>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="sm" onClick={() => handleEdit(q)} data-testid={`edit-btn-${q.id}`}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => handleDelete(q.id)} className="text-red-600 hover:text-red-700 hover:bg-red-50" data-testid={`delete-btn-${q.id}`}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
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