import { useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { AnimatePresence, motion } from 'framer-motion'
import { Download, FileText, X } from 'lucide-react'

import { resumes } from '../constants'

const ResumeModal = ({ open, onClose }) => {
  const dialogRef = useRef(null)
  const closeButtonRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined

    const previousFocus = document.activeElement
    closeButtonRef.current?.focus()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
        return
      }
      if (event.key !== 'Tab') return

      const dialog = dialogRef.current
      if (!dialog) return
      const focusable = dialog.querySelectorAll('a[href], button:not([disabled])')
      if (!focusable.length) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      if (previousFocus instanceof HTMLElement) previousFocus.focus()
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className='resume-modal__backdrop'
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onPointerDown={(event) => {
            if (event.target === event.currentTarget) onClose()
          }}
        >
          <motion.div
            ref={dialogRef}
            role='dialog'
            aria-modal='true'
            aria-labelledby='resume-dialog-title'
            className='resume-modal surface-panel'
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className='resume-modal__header'>
              <div>
                <p className='text-eyebrow uppercase text-muted'>Resumes</p>
                <h2 id='resume-dialog-title' className='text-card-title font-heading text-content'>
                  Download a resume
                </h2>
              </div>
              <button
                ref={closeButtonRef}
                type='button'
                className='resume-modal__close'
                aria-label='Close resume menu'
                onClick={onClose}
              >
                <X size={20} aria-hidden='true' />
              </button>
            </div>

            {resumes.length > 0 ? (
              <ul className='resume-modal__list'>
                {resumes.map((resume) => (
                  <li key={resume.fileName}>
                    <a
                      className='resume-modal__item'
                      href={resume.url}
                      download={resume.fileName}
                    >
                      <FileText size={20} aria-hidden='true' className='resume-modal__icon' />
                      <span className='resume-modal__label'>{resume.title}</span>
                      <Download size={18} aria-hidden='true' className='resume-modal__download' />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className='text-meta text-muted'>No resumes are available right now.</p>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

ResumeModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
}

export default ResumeModal
