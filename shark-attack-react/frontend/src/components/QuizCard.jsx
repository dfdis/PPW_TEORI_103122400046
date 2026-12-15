import { useState } from 'react'

const QUIZ_QUESTIONS = [
  {
    category: 'SHARK SENSES',
    question: 'Sharks can detect tiny amounts of blood in the water.',
    answer: 'FACT',
    explanation:
      'Fakta! Hiu memiliki penciuman yang sangat tajam dan dapat mendeteksi bau darah dari jarak ratusan meter, meski tidak sejauh mitos bermil-mil.',
  },
  {
    category: 'SHARK BIOLOGY',
    question: 'Sharks have bones made of hard calcium just like humans.',
    answer: 'MYTH',
    explanation:
      'Mitos! Rangka hiu tersusun dari tulang rawan (kartilago) yang ringan dan fleksibel, bukan tulang keras.',
  },
  {
    category: 'OCEAN GIANTS',
    question: 'The Whale Shark is the largest fish in the ocean and eats plankton.',
    answer: 'FACT',
    explanation:
      'Fakta! Hiu paus adalah ikan terbesar di dunia dan merupakan filter feeder yang memakan plankton serta ikan kecil.',
  },
  {
    category: 'SHARK BEHAVIOR',
    question: 'All shark species are aggressive predators that hunt humans.',
    answer: 'MYTH',
    explanation:
      'Mitos! Dari lebih 500 spesies hiu, mayoritas tidak berbahaya bagi manusia dan serangan hiu sangat jarang terjadi.',
  },
]

function QuizCard() {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selected, setSelected] = useState(null)
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)

  const currentQuestion = QUIZ_QUESTIONS[currentIndex]
  const isCorrect = selected === currentQuestion.answer

  function handleAnswer(choice) {
    if (selected !== null) return
    setSelected(choice)
    if (choice === currentQuestion.answer) {
      setScore((prev) => prev + 1)
    }
  }

  function handleNext() {
    if (currentIndex + 1 < QUIZ_QUESTIONS.length) {
      setCurrentIndex((prev) => prev + 1)
      setSelected(null)
    } else {
      setFinished(true)
    }
  }

  function handleRestart() {
    setCurrentIndex(0)
    setSelected(null)
    setScore(0)
    setFinished(false)
  }

  if (finished) {
    return (
      <article className="quiz-card">
        <p className="quiz-category">QUIZ COMPLETE</p>
        <h3>
          Skor Kamu: {score} / {QUIZ_QUESTIONS.length}
        </h3>
        <p className="quiz-explanation">
          {score === QUIZ_QUESTIONS.length
            ? 'Luar biasa! Kamu benar semua dan sangat mengenal fakta tentang hiu.'
            : 'Bagus! Coba ulangi kuis untuk mengingat kembali fakta-fakta menarik tentang hiu.'}
        </p>
        <button
          type="button"
          className="quiz-next-btn"
          onClick={handleRestart}
        >
          Ulangi Kuis
        </button>
      </article>
    )
  }

  return (
    <article className="quiz-card">
      <div className="quiz-header">
        <p className="quiz-category">{currentQuestion.category}</p>
        <span className="quiz-progress">
          {currentIndex + 1} / {QUIZ_QUESTIONS.length} • Skor: {score}
        </span>
      </div>

      <h3>{currentQuestion.question}</h3>

      <div className="quiz-options">
        <button
          type="button"
          disabled={selected !== null}
          className={
            selected === 'MYTH'
              ? isCorrect
                ? 'correct'
                : 'wrong'
              : selected !== null && currentQuestion.answer === 'MYTH'
                ? 'correct'
                : ''
          }
          onClick={() => handleAnswer('MYTH')}
        >
          MYTH
        </button>
        <button
          type="button"
          disabled={selected !== null}
          className={
            selected === 'FACT'
              ? isCorrect
                ? 'correct'
                : 'wrong'
              : selected !== null && currentQuestion.answer === 'FACT'
                ? 'correct'
                : ''
          }
          onClick={() => handleAnswer('FACT')}
        >
          FACT
        </button>
      </div>

      {selected !== null && (
        <div
          className={`quiz-feedback ${isCorrect ? 'correct' : 'wrong'}`}
        >
          <strong>
            {isCorrect ? 'Benar!' : `Kurang tepat (Jawaban: ${currentQuestion.answer})`}
          </strong>
          <p>{currentQuestion.explanation}</p>
          <button
            type="button"
            className="quiz-next-btn"
            onClick={handleNext}
          >
            {currentIndex + 1 < QUIZ_QUESTIONS.length
              ? 'Pertanyaan Berikutnya'
              : 'Lihat Skor Akhir'}
          </button>
        </div>
      )}
    </article>
  )
}

export default QuizCard
