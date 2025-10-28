import requests
import sys
import json
from datetime import datetime

class InterviewAceAPITester:
    def __init__(self, base_url="https://q-and-a-vault.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_question_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Error: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_user_registration(self):
        """Test user registration"""
        test_user_data = {
            "email": f"test_user_{datetime.now().strftime('%H%M%S')}@example.com",
            "password": "TestPass123!",
            "name": "Test User"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=test_user_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_id = response['user']['id']
            print(f"   Token: {self.token[:20]}...")
            print(f"   User ID: {self.user_id}")
            return True
        return False

    def test_user_login(self):
        """Test user login with existing credentials"""
        # First register a user
        test_user_data = {
            "email": f"login_test_{datetime.now().strftime('%H%M%S')}@example.com",
            "password": "TestPass123!",
            "name": "Login Test User"
        }
        
        # Register first
        reg_success, reg_response = self.run_test(
            "User Registration for Login Test",
            "POST",
            "auth/register",
            200,
            data=test_user_data
        )
        
        if not reg_success:
            return False
            
        # Now test login
        login_data = {
            "email": test_user_data["email"],
            "password": test_user_data["password"]
        }
        
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'access_token' in response:
            # Update token for subsequent tests
            self.token = response['access_token']
            self.user_id = response['user']['id']
            return True
        return False

    def test_get_current_user(self):
        """Test getting current user info"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        return success

    def test_create_question(self):
        """Test creating a new question"""
        question_data = {
            "question": "What are your greatest strengths?",
            "answer": "My greatest strengths include strong problem-solving skills, excellent communication abilities, and a passion for continuous learning. I consistently deliver high-quality work and collaborate effectively with team members."
        }
        
        success, response = self.run_test(
            "Create Question",
            "POST",
            "questions",
            200,
            data=question_data
        )
        
        if success and 'id' in response:
            self.created_question_id = response['id']
            print(f"   Created Question ID: {self.created_question_id}")
            return True
        return False

    def test_get_questions(self):
        """Test getting all questions"""
        success, response = self.run_test(
            "Get All Questions",
            "GET",
            "questions",
            200
        )
        
        if success and isinstance(response, list):
            print(f"   Found {len(response)} questions")
            return True
        return False

    def test_get_single_question(self):
        """Test getting a single question by ID"""
        if not self.created_question_id:
            print("❌ No question ID available for single question test")
            return False
            
        success, response = self.run_test(
            "Get Single Question",
            "GET",
            f"questions/{self.created_question_id}",
            200
        )
        return success

    def test_update_question(self):
        """Test updating a question"""
        if not self.created_question_id:
            print("❌ No question ID available for update test")
            return False
            
        update_data = {
            "question": "What are your greatest strengths and how do they apply to this role?",
            "answer": "My greatest strengths include strong analytical thinking, excellent communication, and adaptability. These strengths directly apply to this role because..."
        }
        
        success, response = self.run_test(
            "Update Question",
            "PUT",
            f"questions/{self.created_question_id}",
            200,
            data=update_data
        )
        return success

    def test_evaluate_answer(self):
        """Test AI answer evaluation"""
        evaluation_data = {
            "question": "What are your greatest strengths?",
            "expected_answer": "Strong problem-solving skills and excellent communication abilities.",
            "user_answer": "I have good problem solving skills and I communicate well with others."
        }
        
        success, response = self.run_test(
            "Evaluate Answer (AI)",
            "POST",
            "evaluate-answer",
            200,
            data=evaluation_data
        )
        
        if success and 'score' in response and 'feedback' in response:
            print(f"   AI Score: {response.get('score', 'N/A')}")
            print(f"   AI Feedback: {response.get('feedback', 'N/A')[:100]}...")
            return True
        return False

    def test_create_interview_session(self):
        """Test creating an interview session"""
        session_data = {
            "questions_practiced": [
                {
                    "question": "What are your greatest strengths?",
                    "user_answer": "I have strong problem-solving skills",
                    "expected_answer": "Strong problem-solving skills and communication",
                    "score": 85.0,
                    "feedback": "Good answer with specific examples",
                    "is_correct": True
                }
            ],
            "total_questions": 1,
            "score": 85.0
        }
        
        success, response = self.run_test(
            "Create Interview Session",
            "POST",
            "interview-sessions",
            200,
            data=session_data
        )
        return success

    def test_get_interview_sessions(self):
        """Test getting interview sessions"""
        success, response = self.run_test(
            "Get Interview Sessions",
            "GET",
            "interview-sessions",
            200
        )
        
        if success and isinstance(response, list):
            print(f"   Found {len(response)} sessions")
            return True
        return False

    def test_delete_question(self):
        """Test deleting a question"""
        if not self.created_question_id:
            print("❌ No question ID available for delete test")
            return False
            
        success, response = self.run_test(
            "Delete Question",
            "DELETE",
            f"questions/{self.created_question_id}",
            200
        )
        return success

    def test_unauthorized_access(self):
        """Test unauthorized access"""
        # Temporarily remove token
        temp_token = self.token
        self.token = None
        
        success, response = self.run_test(
            "Unauthorized Access Test",
            "GET",
            "questions",
            401  # Should return 401 Unauthorized
        )
        
        # Restore token
        self.token = temp_token
        
        # For this test, success means we got 401 (unauthorized)
        return success

def main():
    print("🚀 Starting InterviewAce API Testing...")
    print("=" * 60)
    
    tester = InterviewAceAPITester()
    
    # Test sequence
    test_results = []
    
    # Authentication Tests
    print("\n📋 AUTHENTICATION TESTS")
    print("-" * 30)
    test_results.append(("User Registration", tester.test_user_registration()))
    test_results.append(("User Login", tester.test_user_login()))
    test_results.append(("Get Current User", tester.test_get_current_user()))
    test_results.append(("Unauthorized Access", tester.test_unauthorized_access()))
    
    # Question Management Tests
    print("\n📋 QUESTION MANAGEMENT TESTS")
    print("-" * 30)
    test_results.append(("Create Question", tester.test_create_question()))
    test_results.append(("Get All Questions", tester.test_get_questions()))
    test_results.append(("Get Single Question", tester.test_get_single_question()))
    test_results.append(("Update Question", tester.test_update_question()))
    
    # AI Evaluation Tests
    print("\n📋 AI EVALUATION TESTS")
    print("-" * 30)
    test_results.append(("AI Answer Evaluation", tester.test_evaluate_answer()))
    
    # Interview Session Tests
    print("\n📋 INTERVIEW SESSION TESTS")
    print("-" * 30)
    test_results.append(("Create Interview Session", tester.test_create_interview_session()))
    test_results.append(("Get Interview Sessions", tester.test_get_interview_sessions()))
    
    # Cleanup Tests
    print("\n📋 CLEANUP TESTS")
    print("-" * 30)
    test_results.append(("Delete Question", tester.test_delete_question()))
    
    # Print final results
    print("\n" + "=" * 60)
    print("📊 FINAL TEST RESULTS")
    print("=" * 60)
    
    passed_tests = []
    failed_tests = []
    
    for test_name, result in test_results:
        if result:
            passed_tests.append(test_name)
            print(f"✅ {test_name}")
        else:
            failed_tests.append(test_name)
            print(f"❌ {test_name}")
    
    print(f"\n📈 Summary: {len(passed_tests)}/{len(test_results)} tests passed")
    print(f"✅ Passed: {len(passed_tests)}")
    print(f"❌ Failed: {len(failed_tests)}")
    
    if failed_tests:
        print(f"\n🔍 Failed Tests:")
        for test in failed_tests:
            print(f"   - {test}")
    
    # Return exit code
    return 0 if len(failed_tests) == 0 else 1

if __name__ == "__main__":
    sys.exit(main())