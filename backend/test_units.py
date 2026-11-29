"""
Unit tests testing endpoint functions directly without socket/anyio layer
"""
from database import SessionLocal, init_db
from models import UserProfile, RoadmapItem, Project
import schemas
import main

def test_direct():
    init_db()
    db = SessionLocal()
    try:
        # Test health
        h = main.health()
        print('Health:', h)
        assert h['status'] == 'ok'

        # Test demo profile
        p = main.load_demo_profile(db=db)
        print('Demo profile:', p.name, p.selected_career_path)
        assert p.name == 'Alex Chen'

        # Test career paths
        req = schemas.CareerPathRequest(profile_id=p.id)
        cp = main.get_career_paths(body=req, db=db)
        print('Career paths count:', len(cp['paths']))
        assert len(cp['paths']) >= 3

        # Test assessment generate
        areq = schemas.AssessmentRequest(profile_id=p.id)
        ass = main.generate_assessment(body=areq, db=db)
        print('Assessment questions:', len(ass['questions']))
        assert len(ass['questions']) == 5

        # Test submit assessment
        sreq = schemas.SubmitAssessmentRequest(assessment_id=ass['assessment_id'], user_answers=[1, 1, 1, 1, 1])
        res = main.submit_assessment(body=sreq, db=db)
        print('Assessment score:', res['score'], 'Gaps:', len(res['skill_gap']['skill_categories']))
        assert res['score'] >= 0

        # Test roadmap
        rreq = schemas.RoadmapRequest(profile_id=p.id)
        rm = main.generate_roadmap(body=rreq, db=db)
        print('Roadmap generated items:', len(rm['roadmap']))
        assert len(rm['roadmap']) > 0

        # Test dashboard
        dash = main.get_dashboard(profile_id=p.id, db=db)
        readiness = dash.get('readiness_score') if isinstance(dash, dict) else dash.readiness_score
        prof = dash.get('profile') if isinstance(dash, dict) else dash.profile
        prof_name = prof.get('name') if isinstance(prof, dict) else prof.name
        print('Dashboard readiness:', readiness, 'Profile name:', prof_name)
        assert prof_name == 'Alex Chen'

        # Test projects
        preq = schemas.ProjectsRequest(profile_id=p.id)
        projs = main.generate_projects(body=preq, db=db)
        print('Projects generated:', len(projs['projects']))
        assert len(projs['projects']) == 3

        # Test interview
        ireq = schemas.InterviewRequest(profile_id=p.id)
        interview = main.generate_interview(body=ireq, db=db)
        questions = interview.get('questions') if isinstance(interview, dict) else interview.questions
        sess_id = interview.get('session_id') if isinstance(interview, dict) else interview.session_id
        print('Interview questions:', len(questions))
        assert len(questions) > 0

        # Test interview answer submit
        ans_req = schemas.SubmitAnswerRequest(
            session_id=sess_id,
            question_index=0,
            user_answer="REST uses HTTP methods and is stateless, while GraphQL allows flexible query schemas."
        )
        critique = main.submit_interview_answer(body=ans_req, db=db)
        c_score = critique.get('score') if isinstance(critique, dict) else critique.score
        print('Interview answer critique score:', c_score)
        assert c_score > 0

        # Test resume bullets
        breq = schemas.ResumeBulletsRequest(profile_id=p.id)
        bullets = main.get_resume_bullets(body=breq, db=db)
        b_list = bullets.get('bullets') if isinstance(bullets, dict) else bullets.bullets
        print('Resume bullets count:', len(b_list))
        assert len(b_list) > 0

        print('🎉 ALL BACKEND BUSINESS LOGIC & ENDPOINTS TESTED AND VERIFIED SUCCESSFULLY!')
    finally:
        db.close()

if __name__ == '__main__':
    test_direct()
