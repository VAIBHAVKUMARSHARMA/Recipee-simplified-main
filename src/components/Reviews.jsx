import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import StarRating from './StarRating';
import supabase from '@/config/supabase';

const Reviews = ({ recipeId, averageRating = 0, totalReviews = 0 }) => {
  const [reviews, setReviews] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    rating: 0,
    title: '',
    content: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingReviews, setIsLoadingReviews] = useState(true);
  const [reviewsError, setReviewsError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const fetchReviews = async () => {
      if (!recipeId) {
        if (isMounted) {
          setReviews([]);
          setIsLoadingReviews(false);
        }
        return;
      }

      try {
        setIsLoadingReviews(true);
        setReviewsError('');

        const { data, error } = await supabase
          .from('reviews')
          .select('*')
          .eq('recipe_id', recipeId)
          .order('created_at', { ascending: false });

        if (error) throw error;

        if (isMounted) {
          setReviews(data || []);
        }
      } catch (error) {
        console.error('Error fetching reviews:', error);
        if (isMounted) {
          setReviews([]);
          setReviewsError('Unable to load reviews right now.');
        }
      } finally {
        if (isMounted) {
          setIsLoadingReviews(false);
        }
      }
    };

    fetchReviews();

    return () => {
      isMounted = false;
    };
  }, [recipeId]);

  const normalizeRating = (value) => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return 0;
    return Math.max(0, Math.min(5, numeric));
  };

  const getUserName = (review) => {
    return review.user_name || review.username || review.user || 'Anonymous';
  };

  const getReviewTitle = (review) => {
    return review.title || review.review_title || '';
  };

  const getReviewContent = (review) => {
    return review.content || review.review || review.comment || '';
  };

  const normalizedReviews = useMemo(() => {
    return reviews.map((review) => ({
      ...review,
      rating: normalizeRating(review.rating),
      user_name: getUserName(review),
      title: getReviewTitle(review),
      content: getReviewContent(review),
      created_at: review.created_at || '',
    }));
  }, [reviews]);

  const calculatedAverage = useMemo(() => {
    const ratings = normalizedReviews
      .map((review) => review.rating)
      .filter((rating) => rating > 0);

    if (ratings.length === 0) {
      return normalizeRating(averageRating);
    }

    const total = ratings.reduce((sum, rating) => sum + rating, 0);
    return total / ratings.length;
  }, [normalizedReviews, averageRating]);

  const displayedReviewCount = normalizedReviews.length || totalReviews || 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.content.trim() || !formData.rating) return;

    setIsSubmitting(true);

    // Simulate API call
    setTimeout(() => {
      const newReview = {
        id: Date.now(),
        user_name: 'You',
        rating: formData.rating,
        title: formData.title,
        content: formData.content,
        created_at: new Date().toISOString().split('T')[0],
      };

      setReviews((prevReviews) => [newReview, ...prevReviews]);
      setFormData({ rating: 0, title: '', content: '' });
      setShowForm(false);
      setIsSubmitting(false);
    }, 500);
  };

  return (
    <div className="space-y-6">
      <div className="border rounded-lg p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-semibold">Reviews</h3>
          <Button onClick={() => setShowForm(!showForm)} variant="outline">
            {showForm ? 'Cancel' : 'Write a Review'}
          </Button>
        </div>

        <div className="text-center mb-6">
          <div className="text-4xl font-bold">{calculatedAverage.toFixed(1)}</div>
          <StarRating rating={calculatedAverage} readonly size="lg" />
          <div className="text-sm text-gray-500 mt-1">
            Based on {displayedReviewCount} review{displayedReviewCount !== 1 ? 's' : ''}
          </div>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="space-y-4 mb-6 p-4 border rounded-lg">
            <div>
              <label className="block mb-2">Your Rating</label>
              <StarRating
                rating={formData.rating}
                onRatingChange={(rating) => setFormData({ ...formData, rating })}
                size="lg"
              />
            </div>

            <div>
              <label className="block mb-2">Title (optional)</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full p-2 border rounded"
                placeholder="Add a title..."
              />
            </div>

            <div>
              <label className="block mb-2">Your Review</label>
              <textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                className="w-full p-2 border rounded h-24"
                placeholder="Share your thoughts..."
                required
              />
            </div>

            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Submitting...' : 'Submit Review'}
            </Button>
          </form>
        )}
      </div>

      <div className="space-y-4">
        <h4 className="text-lg font-medium">All Reviews ({displayedReviewCount})</h4>

        {reviewsError ? (
          <p className="text-center py-8 text-red-500">{reviewsError}</p>
        ) : isLoadingReviews ? (
          <p className="text-center py-8 text-gray-500">Loading reviews...</p>
        ) : normalizedReviews.length === 0 ? (
          <p className="text-center py-8 text-gray-500">No reviews yet. Be the first to review!</p>
        ) : (
          <div className="space-y-4">
            {normalizedReviews.map((review) => (
              <div key={review.id} className="border rounded-lg p-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-blue-600 font-medium">{review.user_name.charAt(0)}</span>
                  </div>
                  <div>
                    <div className="font-medium">{review.user_name}</div>
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <StarRating rating={review.rating} readonly size="sm" />
                      <span>|</span>
                      <span>{review.created_at}</span>
                    </div>
                  </div>
                </div>

                {review.title && <h5 className="font-medium mt-2">{review.title}</h5>}
                <p className="text-gray-700 mt-1">{review.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Reviews;
